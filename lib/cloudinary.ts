import { createHash } from "crypto";

// Solo servidor: usa el API secret.
export const getCloudinaryConfig = () => {
    const strip = (value?: string) => value?.replace(/^["']|["']$/g, "").trim();
    const cloudName = strip(process.env.CLOUDINARY_CLOUD_NAME);
    const apiKey = strip(process.env.CLOUDINARY_API_KEY);
    const apiSecret = strip(process.env.CLOUDINARY_API_SECRET);

    if (!cloudName || !apiKey || !apiSecret) {
        return null;
    }

    return { cloudName, apiKey, apiSecret };
};

export const getUserAssetFolder = (userId: number) => `invitaciones/users/${userId}`;

// https://cloudinary.com/documentation/authentication_signatures
export const signCloudinaryParams = (
    params: Record<string, string | number>,
    apiSecret: string
): string => {
    const toSign = Object.keys(params)
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join("&");

    return createHash("sha1").update(toSign + apiSecret).digest("hex");
};

// Cloudinary firma su respuesta con public_id y version: confirma que la subida es auténtica.
export const isValidUploadResponse = (
    publicId: string,
    version: number,
    signature: string,
    apiSecret: string
) => signCloudinaryParams({ public_id: publicId, version }, apiSecret) === signature;

export const destroyCloudinaryAsset = async (publicId: string, resourceType: "image" | "video") => {
    const config = getCloudinaryConfig();
    if (!config) return false;

    // invalidate: también purga la copia en caché del CDN para que el enlace deje de funcionar.
    const params = { invalidate: "true", public_id: publicId, timestamp: Math.round(Date.now() / 1000) };
    const body = new FormData();
    for (const [key, value] of Object.entries(params)) body.append(key, String(value));
    body.append("api_key", config.apiKey);
    body.append("signature", signCloudinaryParams(params, config.apiSecret));

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${config.cloudName}/${resourceType}/destroy`,
        { method: "POST", body, signal: AbortSignal.timeout(10000) }
    );
    return response.ok;
};
