# Créditos e Licenças dos Modelos 3D

> **Aviso importante de licenciamento:**
> O **código-fonte** deste repositório é licenciado sob a **GNU Affero General Public License v3.0 (AGPL-3.0)** (consulte [LICENSE](./LICENSE)).
> Os **modelos 3D e ativos anatômicos de terceiros** listados abaixo **não** estão cobertos pela AGPL-3.0 — eles permanecem sob as licenças originais definidas por seus respectivos autores. Ao redistribuir, adaptar ou hospedar estes modelos, cumpra os termos de atribuição e compartilhamento (e eventuais restrições comerciais, quando aplicável) de cada licença abaixo.

---

## 1. Corpo Inteiro (`public/models/`)

Os modelos 3D das 5 camadas sistêmicas em `public/models/` foram exportados e otimizados (compressão Draco preservando a hierarquia anatômica individual de cada estrutura) a partir do **Z-Anatomy**, derivado do **BodyParts3D**:

| Arquivo | Camada anatômica | Origem / Autoria | Licença |
| :--- | :--- | :--- | :--- |
| `public/models/skeleton.glb` | Sistema Esquelético | Z-Anatomy (derivado de BodyParts3D / DBCLS) | CC BY-SA 4.0 / CC BY-SA 2.1 JP |
| `public/models/muscles.glb` | Sistema Muscular | Z-Anatomy (derivado de BodyParts3D / DBCLS) | CC BY-SA 4.0 / CC BY-SA 2.1 JP |
| `public/models/vessels.glb` | Sistema Cardiovascular | Z-Anatomy (derivado de BodyParts3D / DBCLS) | CC BY-SA 4.0 / CC BY-SA 2.1 JP |
| `public/models/nervous.glb` | Sistema Nervoso | Z-Anatomy (derivado de BodyParts3D / DBCLS) | CC BY-SA 4.0 / CC BY-SA 2.1 JP |
| `public/models/organs.glb` | Órgãos Viscerais | Z-Anatomy (derivado de BodyParts3D / DBCLS) | CC BY-SA 4.0 / CC BY-SA 2.1 JP |

### Atribuições obrigatórias
- **Z-Anatomy** — Open-source 3D human anatomy atlas
  - Site: https://www.z-anatomy.com/
  - Repositório: https://github.com/Z-Anatomy/Models-of-human-anatomy
  - Licença: [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/)
- **BodyParts3D**, © The Database Center for Life Science (DBCLS)
  - Site: http://lifesciencedb.jp/bp3d/
  - Licença: [Creative Commons Attribution-ShareAlike 2.1 Japan (CC BY-SA 2.1 JP)](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)

---

## 2. Laboratório Anatômico (`public/models/sections/` e `src/data/labSpecimens.js`)

As peças de dissecação/corte sagital do modo Laboratório têm origem e atribuição individuais:

| Arquivo | Peça no app | Obra original | Autor | Origem | Licença |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `public/models/sections/head-sagittal.glb` | Cabeça & Nariz (Corte Sagital) | *Man Hummus* | AnatomyNUIG | [Sketchfab](https://sketchfab.com/3d-models/man-hummus-f799d3a3ef4045778f6af8a711646ad2) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/brain-midsagittal.glb` | Encéfalo Vascular (Corte Mediano) | *Vascular Brain Model - Midsagittal Section* | larevalo | [Sketchfab](https://sketchfab.com/3d-models/vascular-brain-model---midsagittal-section-e9b73c9fa3d3485aa7ac0b0797ea1e0b) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/heart-4chamber.glb` | Coração (Corte 4 Câmaras) | *Cardiac Anatomy: Subcostal 4 Chamber Echo Plane* | E-learning UMCG | [Sketchfab](https://sketchfab.com/3d-models/cardiac-anatomy-subcostal-4-chamber-echo-plane-d6a38567d2d24cb2acfb5f5c563e9651) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `public/models/sections/heart-external.glb` | Coração (Anatomia Externa & Coronárias) | *Realistic Human Heart - Diagram* | ModoVIs | [Sketchfab](https://sketchfab.com/3d-models/realistic-human-heart-diagram-945e0786629c4f7d87995950fdc0a581) | Free Standard (Sketchfab), com permissão de redistribuição a confirmar |
| `public/models/sections/kidney-coronal.glb` | Rim (Corte Coronal) | *Kidney Cross-section* | thunderpig | [Sketchfab](https://sketchfab.com/3d-models/kidney-cross-section-b59cc02d4e964af7a2c1fcb0001919d8) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/airways-lungs.glb` | Vias Aéreas e Pulmões (Árvore Brônquica) | *Anatomy of the airways* | E-learning UMCG | [Sketchfab](https://sketchfab.com/3d-models/anatomy-of-the-airways-ad7d7e16b98f421db0cda79f265fcc8d) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `public/models/sections/female-reproductive.glb` | Sistema Reprodutor Feminino (Corte Coronal) | *Female Reproductive Organs-X Section* | CVallance | [Sketchfab](https://sketchfab.com/3d-models/female-reproductive-organs-x-section-6c89dc45574c40b3981e8de6310d28d4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/pancreas-coronal.glb` | Pâncreas e Duodeno (Corte Interno) | *Human Pancreas Cross section* | arloopa | [Sketchfab](https://sketchfab.com/3d-models/human-pancreas-cross-section-f7b30e11b5df445fbdfe0e262e777c85) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/diaphragm.glb` | Diafragma (Cúpulas e Hiatos) | *Human Diaphragm* | Devden | [Sketchfab](https://sketchfab.com/3d-models/human-diaphragm-b62b76467c6948fbb735c78c0c428d65) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/cardiopulmonary-section.glb` | Coração e Pulmões (Corte Cardiopulmonar) | *Model de pulmó i cor humà (pulmons i cor), MDEIE* | Giravolt | [Sketchfab](https://sketchfab.com/3d-models/model-de-pulmo-i-cor-huma-pulmons-i-cor-mdeie-77505589ef494d859e3528c98aa5e784) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/male-reproductive.glb` | Sistema Reprodutor Masculino e Bexiga (Corte) | *MALE REPRODUCTIVE SYSTEM* | prabhatsharma8030 | [Sketchfab](https://sketchfab.com/3d-models/male-reproductive-system-17bdcd1c2e9046d1abde72eff5c2cd0d) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/liver-biliary.glb` | Fígado, Vesícula e Vias Biliares | *Z-Anatomy (Liver & Biliary Tree Extraction)* | Z-Anatomy / BodyParts3D | [Z-Anatomy](https://www.z-anatomy.com/) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `public/models/sections/stomach-coronal.glb` | Estômago e Esôfago (Corte Coronal) | *Oesophageal & Stomach Disease* | Liz Paton (University of Dundee) | [Sketchfab](https://sketchfab.com/3d-models/oesophageal-stomach-disease-fa692a82f72349a08d3667e94aa9e702) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/breast-anatomy.glb` | Mama Feminina (Glândula Mamária em Corte) | *Human Female Breast Anatomy* | Anatomy by Doctor Jana | [Sketchfab](https://sketchfab.com/3d-models/human-female-breast-anatomy-e521ddef44924d67a612d41764779505) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/models/sections/intestines.glb` | Intestino Delgado e Intestino Grosso | *Small and large intestine* | antonia.sundberg | [Sketchfab](https://sketchfab.com/3d-models/small-and-large-intestine-8a1ca8e3ca224cdeb9264674416bde38) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

---

## Nota sobre uso comercial e redistribuição
- **Uso não comercial:** `heart_4chamber` e `airways_lungs` são **CC BY-NC-SA 4.0**. Só podem ser usados sem fins comerciais, e adaptações precisam manter a mesma licença.
- **Permissão a confirmar:** `heart_external` usa a licença **"Free Standard" do Sketchfab**, que não é Creative Commons. A permissão para redistribuir o arquivo neste repositório ainda precisa ser confirmada.
- As demais peças usam `CC BY 4.0`, `CC BY-SA 4.0` ou `CC BY-SA 2.1 JP`, que permitem compartilhar e adaptar com atribuição.
- Novas peças do Laboratório devem entrar na tabela acima com autor, origem e licença.
