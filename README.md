# Morfos 3D 

Visualizador web interativo de anatomia humana em 3D voltado para estudantes de medicina, docentes e profissionais de saúde, com suporte a desktop, tablet e celular.

## Principais Recursos
- **Atlas 3D (Corpo Inteiro):** 5 camadas sistêmicas reais em `.glb` com compressão Draco (*Ossos*, *Músculos*, *Vasos*, *Nervos* e *Órgãos*), carregamento sob demanda, controle de opacidade, isolamento, ocultação e *Vista explodida*.
- **Acidentes Anatômicos 3D:** pins interativos sobre os principais ossos com nomenclatura multilíngue (**Português**, **Inglês** e **Latim** — *Terminologia Anatomica*) e foco suave da câmera.
- **Corte Anatômico:** planos de corte em tempo real (sagital, coronal e axial) com presets clínicos.
- **Laboratório Anatômico:** peças de corte e dissecação com pins mapeados e roteiro guiado.
- **Quiz 3D:** modos *Encontre no 3D* e *Identifique a estrutura* com filtros por sistema e região, dicas progressivas e revisão pós-quiz.
- **Tutor IA Anatômico:** chat em streaming (SSE) via Gemini com contexto 3D, Modo Consulta Geral, histórico salvo localmente e **Entity Linking (IA → 3D)** que transforma estruturas e acidentes citados nas respostas em links clicáveis para focar direto no modelo 3D.

- **App instalável (PWA):** instala no computador e no celular. Depois de instalado, baixa os modelos e funciona sem internet (exceto o Tutor IA). Atualizações entram sozinhas quando o app é reaberto.

## Stack Técnica
- **Frontend:** React 19 (JavaScript puro), Vite 8, Tailwind CSS v4, Lucide Icons
- **3D / WebGL:** Three.js, React Three Fiber, Drei, compressão Draco, AgX Tone Mapping e iluminação procedural de estúdio clínico
- **Backend / IA:** Vercel Serverless Function (`api/chat.js`) com Google Gemini API (SSE)
- **Qualidade:** `oxlint`, `node --test`

## Como rodar localmente

### Pré-requisitos
- **Node.js 20+** (LTS)
- Uma chave da API do Google Gemini (`GEMINI_API_KEY`) para habilitar o **Tutor IA** (o restante do atlas 3D funciona sem a chave).

### Passo a passo
1. Instale as dependências:
   ```bash
   npm install
   ```
2. Crie o arquivo `.env.local` a partir do modelo `.env.example` e informe sua chave:
   ```bash
   cp .env.example .env.local
   ```
   Edite `.env.local`:
   ```env
   GEMINI_API_KEY=sua_chave_aqui
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
   *(Para testar também no celular/tablet na mesma rede Wi-Fi, use `npm run dev -- --host`.)*

### Scripts disponíveis
- `npm run dev` — servidor de desenvolvimento Vite (inclui rota local `/api/chat`)
- `npm run lint` — verificação estática com `oxlint`
- `npm test` — suíte de testes unitários com `node --test`
- `npm run build` — build de produção em `dist/`
- `npm run preview` — pré-visualização local do build

## Licença

Este projeto adota licenciamento separado entre **código-fonte** e **modelos 3D de terceiros**:

- **Código-fonte:** licenciado sob a **GNU Affero General Public License v3.0 (AGPL-3.0)** — Copyright © 2026 [PEDRO OLIVEIRA]. Consulte o arquivo [LICENSE](./LICENSE) para o texto completo.
- **Modelos 3D e ativos anatômicos:** **não** são cobertos pela AGPL-3.0. Cada modelo segue a licença original de seu respectivo autor (`CC BY-SA 4.0`, `CC BY-SA 2.1 JP`, `CC BY 4.0`, `CC BY-NC-SA 4.0`), conforme detalhado em [CREDITS.md](./CREDITS.md).
  - *Nota:* modelos eventualmente marcados como **`CC BY-NC`** são restritos exclusivamente a uso educacional e não comercial.

> **Aviso educacional:** o conteúdo deste atlas e as respostas do Tutor IA têm finalidade estritamente educacional e não substituem avaliação, diagnóstico ou conduta médica para pacientes reais.
