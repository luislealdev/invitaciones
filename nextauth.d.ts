import { Session } from 'next-auth';
import { Role } from '@prisma/client';

declare module 'next-auth' {
    interface Session {
        // Auth.js declara el id como texto; aquí es el id numérico de Prisma.
        user: {
            id: number;
            email: string;
            name?: string | null;
            image?: string | null;
            role?: Role;
        };
    }

    interface User {
        role?: Role;
    }
}

declare module '@auth/core/jwt' {
    interface JWT {
        data?: Session['user'];
    }
}
