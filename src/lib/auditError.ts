import type { AuditErrorCode } from "@/types/audit";

export class AuditError extends Error {
    code: AuditErrorCode;
    status: number;

    /*
     * DOCU: Error the API route turns into a JSON response
     * @param {AuditErrorCode} code - Short code the UI reacts to
     * @param {string} message - Text safe to show to the visitor
     * @param {number} status - HTTP status for the response
     */
    constructor(code: AuditErrorCode, message: string, status: number) {
        super(message);
        this.code = code;
        this.status = status;
    }
}