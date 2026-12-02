// Account endpoints that need the signed-in user. Like api/todos.js, each function
// takes `authFetch` from AuthContext.

// Renames the signed-in user. Resolves to { message, user }.
export function updateName(authFetch, name) {
    return authFetch('/auth/account', {
        method: 'PATCH',
        body: JSON.stringify({ name }),
    });
}

// Changes the password after checking the current one. Every other device is logged
// out; resolves to { message, accessToken } with this device's new session (the
// response also sets a new refresh cookie, hence credentials).
export function changePassword(authFetch, currentPassword, newPassword) {
    return authFetch('/auth/password', {
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ currentPassword, newPassword }),
    });
}

// Permanently deletes the account and all of its data. `password` is checked again.
export function deleteAccount(authFetch, password) {
    return authFetch('/auth/account', {
        method: 'DELETE',
        credentials: 'include',
        body: JSON.stringify({ password }),
    });
}
