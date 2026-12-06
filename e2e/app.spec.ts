import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function resetApp(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.getByTestId('transport')).toBeVisible();
}

async function runQuickSession(page: Page): Promise<void> {
  await page.getByTestId('headphone-check').check();
  await page.getByTestId('transport').click();
  await expect(page.getByTestId('transport')).toContainText('Encerrar sessão', {
    timeout: 20_000
  });
  await page.getByTestId('transport').click();
  await expect(page.getByTestId('transport')).toContainText('Iniciar sessão', {
    timeout: 20_000
  });
  await expect(page.getByText('Resultado da última sessão')).toBeVisible();
}

test('gate de fones libera o início e o guardrail de 30 Hz aparece e some', async ({
  page
}) => {
  await resetApp(page);

  const transport = page.getByTestId('transport');
  await expect(transport).toBeDisabled();

  await page.getByTestId('headphone-check').check();
  await expect(transport).toBeEnabled();

  await page.getByTestId('mode-binaural').click();
  await expect(page.getByTestId('guardrail')).toBeVisible();
  await expect(page.getByTestId('guardrail')).toContainText('Acima de ~30 Hz');

  await page.getByTestId('use-monaural').click();
  await expect(page.getByTestId('guardrail')).toHaveCount(0);
});

test('sessão cega exige batimento e palpite antes de revelar', async ({ page }) => {
  await resetApp(page);

  await page.getByTestId('headphone-check').check();
  await page.getByTestId('blind-toggle').click();
  await runQuickSession(page);

  const reveal = page.getByTestId('reveal');
  await expect(reveal).toBeDisabled();

  await page.getByTestId('beat-select').selectOption('yes');
  await expect(reveal).toBeDisabled();

  await page.getByTestId('guess-select').selectOption('unsure');
  await expect(reveal).toBeEnabled();

  await reveal.click();
  await page.getByTestId('pin-input').fill('1234');
  await page.getByTestId('pin-confirm').fill('1234');
  await page.getByTestId('pin-submit').click();

  await expect(page.getByTestId('hide-reveal')).toBeVisible();
  await expect(page.getByText(/condição\s+(ativa|sham)/)).toBeVisible();

  const record = await page.evaluate(() => {
    const raw = window.localStorage.getItem('neurosound.sessions.v1') ?? '[]';
    return JSON.parse(raw)[0];
  });
  expect(record.headphones).toBe(true);
  expect(record.beatPerceived).toBe('yes');
  expect(record.guess).toBe('unsure');
  expect(record.endedAt).not.toBe('');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-csv').click()
  ]);
  const path = await download.path();
  const csv = await readFile(path!, 'utf8');
  const header = csv.replace(/^\uFEFF/, '').split('\r\n')[0];
  expect(header.split(',')).toHaveLength(32);
  expect(csv).toContain('yes');
  expect(csv).toContain('unsure');
});

test('sessão manual não pede palpite de condição', async ({ page }) => {
  await resetApp(page);
  await runQuickSession(page);

  await expect(page.getByTestId('guess-select')).toHaveCount(0);
  await expect(page.getByText('Não se aplica: em modo manual')).toBeVisible();
});

test('recupera uma sessão órfã sem inventar duração', async ({ page }) => {
  await resetApp(page);
  await page.evaluate(() => {
    const startedAt = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    window.localStorage.setItem(
      'neurosound.sessions.v1',
      JSON.stringify([{ id: 'NS-ORPH', startedAt, condition: 'active' }])
    );
  });
  await page.reload();

  await expect(page.getByTestId('orphan-panel')).toBeVisible();
  await page.getByTestId('recover-NS-ORPH').click();
  await expect(page.getByTestId('orphan-panel')).toHaveCount(0);

  const record = await page.evaluate(() => {
    const raw = window.localStorage.getItem('neurosound.sessions.v1') ?? '[]';
    return JSON.parse(raw)[0];
  });
  expect(record.endedAt).toBeTruthy();
  expect(record.elapsedSec).toBeGreaterThanOrEqual(590);
  expect(record.elapsedSec).toBeLessThanOrEqual(610);
  expect(record.notes).toContain('[sessão interrompida]');
});

test('relatório do estudo baixa Markdown com o índice de Bang', async ({ page }) => {
  await resetApp(page);
  await page.evaluate(() => {
    const now = new Date().toISOString();
    window.localStorage.setItem(
      'neurosound.sessions.v1',
      JSON.stringify([
        {
          id: 'NS-A',
          startedAt: now,
          endedAt: now,
          condition: 'active',
          blind: true,
          guess: 'active',
          beatPerceived: 'yes',
          headphones: true,
          participant: 'P01',
          protocolName: 'Foco'
        },
        {
          id: 'NS-B',
          startedAt: now,
          endedAt: now,
          condition: 'sham',
          blind: true,
          guess: 'unsure',
          beatPerceived: 'no',
          headphones: true,
          participant: 'P01',
          protocolName: 'Foco'
        }
      ])
    );
  });
  await page.reload();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('study-report').click()
  ]);
  const path = await download.path();
  const report = await readFile(path!, 'utf8');
  expect(report).toContain('índice de Bang');
  expect(report).toContain('| Ativa | 1 | 1 | 0 | 0 | 0 | +1,00 |');
  expect(report).toContain('| Sham | 1 | 0 | 0 | 1 | 0 | +0,00 |');
  expect(report).toContain('descritivo');
});

test('modo participante exige fones e só sai com PIN', async ({ page }) => {
  await resetApp(page);

  await page.getByTestId('participant-enter').click();
  await page.getByTestId('participant-code').fill('P-E2E');
  await page.getByTestId('participant-code-submit').click();

  await page.getByTestId('pin-input').fill('1234');
  await page.getByTestId('pin-confirm').fill('1234');
  await page.getByTestId('pin-submit').click();

  const transport = page.getByTestId('participant-transport');
  await expect(transport).toBeVisible();
  await expect(transport).toBeDisabled();

  await page.getByTestId('participant-check').check();
  await expect(transport).toBeEnabled();

  await page.getByTestId('participant-exit').click();
  await page.getByTestId('pin-input').fill('1234');
  await page.getByTestId('pin-submit').click();

  await expect(page.getByTestId('tab-session')).toBeVisible();
  await expect(page.getByTestId('participant-transport')).toHaveCount(0);
});
