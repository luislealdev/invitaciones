import { wahaFetch } from "@/lib/waha";
import { cleanPhoneNumber } from "./whatsapp";

export interface WhatsAppResponse {
    ok: boolean;
    status?: number;
    message?: string;
}

/**
 * Envía un mensaje de texto (o imagen con pie de foto) por WhatsApp usando WAHA.
 *
 * @param phone - Número de teléfono del destinatario
 * @param message - Texto del mensaje o pie de foto de la imagen
 * @param sessionName - Sesión de WAHA; sin ella usa WAHA_SESSION o 'default' (mensajes de la plataforma)
 * @param imageUrl - URL pública de la imagen a enviar (opcional)
 */
export const sendWhatsApp = async (
    phone: string,
    message?: string,
    sessionName?: string,
    imageUrl?: string
): Promise<WhatsAppResponse> => {
    const formattedPhone = cleanPhoneNumber(phone);
    if (!formattedPhone) {
        return { ok: false, message: 'Número de teléfono inválido' };
    }

    if (!process.env.WAHA_BASE_URL) {
        console.warn('sendWhatsApp: falta la variable de entorno WAHA_BASE_URL');
        return { ok: false, message: 'El servicio de WhatsApp no está configurado' };
    }

    const session = sessionName?.trim() || process.env.WAHA_SESSION || 'default';
    const chatId = `${formattedPhone}@c.us`;
    const payload = imageUrl
        ? {
              session,
              chatId,
              caption: message,
              file: {
                  mimetype: imageUrl.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg',
                  filename: imageUrl.split('/').pop()?.split('?')[0] || 'image.jpg',
                  url: imageUrl,
              },
          }
        : { session, chatId, text: message };

    try {
        const response = await wahaFetch(
            imageUrl ? '/api/sendFile' : '/api/sendText',
            { method: 'POST', body: JSON.stringify(payload) },
            15000
        );

        if (!response.ok) {
            const body = await response.text().catch(() => '');
            console.error('sendWhatsApp: error enviando mensaje', { status: response.status, body });
            return { ok: false, status: response.status, message: 'WhatsApp no aceptó el mensaje' };
        }

        return { ok: true, status: response.status };
    } catch (error: unknown) {
        console.error('sendWhatsApp: fallo de red o timeout', error);
        return { ok: false, message: 'No se pudo conectar con el servicio de WhatsApp' };
    }
};
