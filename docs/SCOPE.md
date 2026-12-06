# Escopo do NeuroSound

O que o projeto é, o que ele não é, e por quê. Serve para evitar que uma boa ideia
vire um produto incoerente.

## Dentro do escopo

| Área | Descrição |
|---|---|
| Síntese acústica | batimentos binaurais, AM monaural, isocrônico, híbrido |
| DSP | acumulador de fase, ITD fracionário, ILD suave, CFC theta–gamma |
| Segurança de áudio | limiter por amostra, soft clip, fade, timer |
| Medição | FFT, envelope, correlação, diagnóstico offline |
| Protocolos | 5 presets com modo de entrega justificado |
| Condição controle | sham silencioso e sham destoante |
| Documentação | decisões, protocolo de validação, limitações |

## Fora do escopo

| Área | Por quê |
|---|---|
| tTIS elétrico | corrente no crânio; hardware médico, Anvisa, risco real |
| tDCS / tACS | idem; requer eletrodos e controle de corrente |
| tFUS / LIFU | ultrassom focalizado exige arrays, correção de aberração, neuronavegação e segurança específica |
| Cimática / Figuras de Chladni | padrões de onda estacionária não se aplicam ao crânio; condução óssea é difusa |
| HRTF como modo padrão | depende do navegador, adiciona coloração e pode degradar o batimento; fica como experimento opcional |
| **taVNS** | modalidade elétrica, alvo e aparelho diferentes (ver abaixo) |
| Diagnóstico / tratamento | não é dispositivo médico; sem claims clínicos |
| Medição de SPL | o app não conhece a sensibilidade do fone |
| EEG / neurofeedback | exige hardware e outro produto |
| **CLAS** (*closed-loop auditory stimulation*) | exige EEG em tempo real para alinhar o som à fase da oscilação lenta; o app entrega estímulo **aberto**, não fecha a malha |
| **GENUS** (40 Hz luz + som) | é um dispositivo médico combinado, com protocolo de 6 meses e desfecho clínico; o preset de 40 Hz do app **não** é GENUS e não herda sua evidência |

---

## taVNS — por que está fora (por ora)

**O que é.** Estimulação transcutânea do ramo auricular do nervo vago (ABVN), com
eletrodos na cymba concha (a "concha" da orelha). A via proposta é
ABVN → núcleo do trato solitário → locus coeruleus → noradrenalina, com um ramo
parassimpático via núcleo motor dorsal.

**Por que não cabe no NeuroSound:**

1. **É elétrica, não acústica.** O app não tem como entregar corrente. Seria outro
   hardware, outro firmware e outro pipeline de segurança.
2. **O alvo é o nervo, não o córtex.** O mecanismo e a dosimetria (frequência,
   largura de pulso, corrente) não têm relação com Δf acústico.
3. **É dispositivo médico.** Estimulador elétrico exige IEC 60601, controle de
   corrente, monitoramento de impedância e registro regulatório. É um caminho
   separado do PWA.
4. **A evidência é heterogênea.** Há ensaios em depressão, epilepsia, inflamação,
   dor e zumbido, com resultados mistos e dosimetria não padronizada. Promissor,
   não estabelecido.

**Sobre "estimulação acústica do vago":** a orelha é inervada pelo vago (nervo de
Arnold), mas **som não estimula seletivamente o ABVN**. Produtos que vendem isso
não têm base mecanística demonstrada. O NeuroSound não fará esse claim.

**A adjacência legítima.** O único ponto em comum é anatômico: a orelha. Um
produto combinado (fones + eletrodos auriculares) seria plausível como *linha de
pesquisa separada*, com protocolo e regulação próprios — não como feature do app.

**Decisão:** o NeuroSound permanece 100% acústico. Se taVNS entrar, entra como
projeto irmão, com documento, hardware e aprovação ética próprios.

---

## Critério para adicionar algo novo

Uma feature só entra se responder "sim" a todas:

1. É acústica?
2. Pode ser gerada em tempo real pelo worklet?
3. É mensurável pelo harness offline?
4. Não exige claim médico para fazer sentido?
5. Tem um modo sham crível?

Se qualquer resposta for "não", vira projeto separado.
