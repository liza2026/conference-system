import { execSync } from 'node:child_process'
import { compose, keepStack, STACK, usesOwnStack } from './stack'

function backendLogs() {
  try {
    return execSync(compose('logs --tail 40 backend'), { cwd: '..', encoding: 'utf8' })
  } catch {
    return '(лог бэкенда недоступен)'
  }
}

/** Остановить, если бэкенд упал */
function backendExited() {
  try {
    return execSync(compose('ps --status exited -q backend'), { cwd: '..', encoding: 'utf8' }).trim() !== ''
  } catch {
    return false
  }
}

async function waitForBackend() {
  const deadline = Date.now() + 180_000
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${STACK.url}/api/auth/csrf`)
      if (response.status === 204) return
    } catch {
      // сайт ещё не отвечает
    }
    if (backendExited()) {
      throw new Error(`Бэкенд тестового стека упал при старте. Последние строки лога:\n${backendLogs()}`)
    }
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }
  throw new Error(`Тестовый стек не поднялся за 3 минуты. Лог бэкенда:\n${backendLogs()}`)
}

/** Перед тестами поднимает чистый отдельный стек со своей пустой базой */
export default async function globalSetup() {
  if (!usesOwnStack) return

  console.log('Поднимаю тестовый стек (первый раз сборка займёт несколько минут)...')
  if (!keepStack) {
    execSync(compose('down -v --remove-orphans'), { cwd: '..', stdio: 'inherit' })
  }
  execSync(compose('up -d --build --wait'), { cwd: '..', stdio: 'inherit' })
  await waitForBackend()
}
