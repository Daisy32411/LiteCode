import { ApiError, request } from '../../api'

export type AccountProfile = {
    username: string     // Постоянный логин аккаунта.
    email: string
    displayName: string  // Псевдоним, который можно менять в профиле.
}

export async function accountProfile(token: string, signal: AbortSignal): Promise<AccountProfile> {
    const response = await request('/users/me/profile', {
        signal,
        headers: { Authorization: 'Bearer ' + token },
    })
    return readProfile(response)
}

export async function saveDisplayName(
    token: string,
    displayName: string,
    signal: AbortSignal,
): Promise<AccountProfile> {
    const response = await request('/users/me/profile', {
        method: 'PATCH',
        signal,
        headers: {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json',
        },
        // Имя поля совпадает с UpdateDisplayNameRequest в Java.
        body: JSON.stringify({ displayName }),
    })
    return readProfile(response)
}

async function readProfile(response: Response): Promise<AccountProfile> {
    const data = await response.json().catch(() => null)

    if (
        typeof data?.username !== 'string' ||
        typeof data.email !== 'string' ||
        typeof data.displayName !== 'string'
    ) {
        throw new ApiError('The server returned incomplete profile data.')
    }

    return { username: data.username, email: data.email, displayName: data.displayName }
}