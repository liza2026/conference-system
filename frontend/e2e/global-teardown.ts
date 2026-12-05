import { execSync } from 'node:child_process'
import { compose, keepStack, usesOwnStack } from './stack'

/** После тестов удаляет тестовый стек вместе со всеми его данными */
export default async function globalTeardown() {
  if (!usesOwnStack || keepStack) return

  execSync(compose('down -v --remove-orphans'), { cwd: '..', stdio: 'inherit' })
}