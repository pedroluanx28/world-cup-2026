# Copa do Mundo 2026 – Simulador Mata-Mata

## Como rodar

```bash
npm install       # instala dependências de todos os pacotes
npm run dev       # sobe backend (3001) + frontend (5173) simultaneamente
```

Abra http://localhost:5173 no browser.

## Estrutura

```
packages/
  frontend/   React + Vite + Tailwind + TypeScript
  backend/    Express + Socket.io + TypeScript
```

## APIs usadas

ESPN API (gratuita, sem chave):
- Scoreboard: scoreboard?dates=YYYYMMDD
- Detalhe:    summary?event={id}
