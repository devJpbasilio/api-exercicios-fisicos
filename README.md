# API de Exercícios Físicos (PT-BR)

3.242 exercícios funcionais traduzidos para o português, com atributos completos
(dificuldade, músculos, equipamento, postura, padrão de movimento, plano de
movimento, mecânica, lateralidade, classificação) e ícones SVG por grupo
muscular e equipamento. Pronta para servir um app de treino.

## Requisitos
- Node.js **22.5+** (usa o SQLite nativo do Node — sem dependências de compilação)

## Como rodar
```bash
npm install
npm start
# API em http://localhost:3000
```

## Endpoints

| Endpoint | Descrição |
|---|---|
| `GET /api/exercises` | Lista paginada com filtros |
| `GET /api/exercises/:idOrSlug` | Detalhe completo (todos os campos EN + PT) |
| `GET /api/random?count=5` | Exercícios aleatórios (aceita os mesmos filtros) |
| `GET /api/muscles` | Grupos musculares com contagens |
| `GET /api/equipment` | Equipamentos com contagens |
| `GET /api/difficulties` | Níveis de dificuldade |
| `GET /api/body-regions` | Regiões do corpo |
| `GET /api/classifications` | Classificações (Musculação, Calistenia, LPO...) |
| `GET /api/postures` | Posturas |
| `GET /api/movement-patterns` | Padrões de movimento |
| `GET /images/muscles/{slug}.svg` | Ícone do grupo muscular |
| `GET /images/equipment/{slug}.svg` | Ícone do equipamento |

### Filtros de `/api/exercises` e `/api/random`
`muscle`, `equipment`, `difficulty`, `body_region`, `classification`,
`laterality`, `mechanics`, `force_type`, `posture` (valores em inglês) —
ou as variantes `*_pt` com valores em português. Mais `search` (busca no nome
PT ou EN), `page` e `limit` (máx. 100).

Exemplos:
```
/api/exercises?muscle=Chest&difficulty=Novice&limit=10
/api/exercises?muscle_pt=Glúteos&equipment_pt=Kettlebell
/api/exercises?search=agachamento&page=2
/api/random?count=8&body_region=Lower Body
```

## Estrutura
```
api/
├── server.js          # API Express
├── db/exercises.db    # Banco SQLite (tabela exercises + FTS)
├── data/exercises.json# Mesmos dados em JSON (ex.: importar no Firebase)
└── public/images/     # 16 ícones de músculos + 39 de equipamentos (SVG)
```

## Uso direto do banco (sem API)
O `db/exercises.db` pode ser embutido no app (Room/SQLDelight no Android,
GRDB/Core Data no iOS, sqflite no Flutter, expo-sqlite no React Native).
Tabela `exercises`: cada campo existe em `_en` e `_pt`
(ex.: `name_en`/`name_pt`, `difficulty_en`/`difficulty_pt`).

## Fotos e vídeos de demonstração
2.013 exercícios têm vídeo real de demonstração do movimento (`video_demo_url` /
`video_demo_embed`) e 950 têm vídeo explicativo (`video_explanation_url`).
`image_demo` traz a foto do movimento (thumbnail oficial do YouTube) — use como
imagem do card e abra o vídeo (ou embede com `video_demo_embed`) no detalhe.
Quando `image_demo` for null, use `image_muscle`/`image_equipment` como fallback:
`<img src={ex.image_demo ?? API + ex.image_muscle} />`

Fonte dos dados: Functional Fitness Exercise Database v2.9 (uso pessoal).
