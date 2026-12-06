// Next's cache APIs only work inside the Next runtime; tests call the data layer directly.
export const cacheLife = () => {};
export const cacheTag = () => {};
export const refresh = () => {};
export const updateTag = () => {};
export const revalidateTag = () => {};
