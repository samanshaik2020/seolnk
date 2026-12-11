export type LinkSecrets = {
    url: string
    password_hash?: string | null
}

export function bioLinkData<Link extends LinkSecrets>(link: Link, publicView = false) {
    const { password_hash, url, ...fields } = link
    return {
        ...fields,
        has_password: Boolean(password_hash),
        url: publicView && password_hash ? null : url,
    }
}
