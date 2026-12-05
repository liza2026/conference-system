/** Параметры отдельного тестового стека (см. docker-compose.e2e.yml в корне проекта) */
export const STACK = {
  project: 'conference-e2e',
  file: 'docker-compose.e2e.yml',
  dbUser: 'e2e',
  dbName: 'e2e',
  url: 'http://localhost:8082',
}

/** Если задан E2E_BASE_URL, тесты идут по чужому стеку, и свой поднимать не нужно */
export const usesOwnStack = !process.env.E2E_BASE_URL

/** E2E_KEEP=1: не стирать стек перед запуском и не останавливать после */
export const keepStack = !!process.env.E2E_KEEP

export const compose = (args: string) => `docker compose -p ${STACK.project} -f ${STACK.file} ${args}`