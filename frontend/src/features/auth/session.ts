const TOKEN_KEY = 'litecode.accessToken'

export function readAccessToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function storeAccessToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token)
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // При выключенном хранилище состояние входа живёт до обновления страницы.
  }
}
