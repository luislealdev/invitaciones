// Textos por defecto para enviar invitaciones. Variables: {nombre}, {evento}, {fecha}, {link}.
export const DEFAULT_WHATSAPP_MESSAGE = [
    "¡Hola {nombre}! 🎉",
    "",
    "Te invito a *{evento}* el {fecha}.",
    "",
    "Aquí está tu invitación, ahí mismo puedes confirmar tu asistencia:",
    "{link}",
].join("\n");

export const DEFAULT_EMAIL_SUBJECT = "Estás invitado a {evento}";

export const DEFAULT_EMAIL_MESSAGE = [
    "¡Hola {nombre}!",
    "",
    "Me encantaría que me acompañes en {evento} el {fecha}.",
    "",
    "Abre tu invitación para ver todos los detalles y confirmar tu asistencia.",
].join("\n");

export const INVITATION_MESSAGE_VARIABLES = ["{nombre}", "{evento}", "{fecha}", "{link}"];

export interface IInvitationMessageValues {
    nombre: string;
    evento: string;
    fecha: string;
    link: string;
}

export const renderInvitationMessage = (template: string, values: IInvitationMessageValues) =>
    template.replace(/\{(nombre|evento|fecha|link)\}/g, (_, key: keyof IInvitationMessageValues) => values[key]);
