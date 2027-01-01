/** Ask Cloudinary for a right-sized, modern-format copy. Local development files pass through. */
export const sized = (url: string, width: number) => url.startsWith("https://res.cloudinary.com/") ? url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`) : url;
