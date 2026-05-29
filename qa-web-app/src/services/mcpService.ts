import {
    AttributeType,
    IEntityMetadata,
    IAttributeMetadata,
    IOptionSetValue,
    RequirementLevel
} from "../types";

interface IMCPServiceConfig {
    serverUrl: string;
    apiKey?: string;
    timeout: number;
    retryAttempts: number;
    retryDelay: number;
    cacheTimeout: number;
    enableLogging: boolean;
}

interface IHealthResponse {
    status?: string;
    version?: string;
    timestamp?: string;
}

interface IMcpJsonLdAttribute {
    propertyID?: string;
    name?: string;
    alternateName?: string;
    dataType?: string;
    valueRequired?: boolean;
    requirementLevel?: string;
    maxLength?: number;
    description?: string;
    targets?: string[];
    optionSet?: Array<{ value: number; label: string; isDefault?: boolean; color?: string }>;
}

interface IMcpJsonLdEntity {
    "@id"?: string;
    "@type"?: string;
    name?: string;
    alternateName?: string;
    description?: string;
    variableMeasured?: IMcpJsonLdAttribute[];
}

interface IMcpJsonLdCatalog {
    "@context"?: Record<string, unknown>;
    "@type"?: string;
    name?: string;
    dataset?: IMcpJsonLdEntity[];
}

type MCPEventName = "connected" | "disconnected" | "schemaRefreshed" | "error";
type MCPEventHandler = (payload?: unknown) => void;

class MCPLogger {
    public logRequest(url: string, method: string): void {
        console.log(`[MCP] ${method} ${url}`);
    }

    public logResponse(url: string, status: number, duration: number): void {
        console.log(`[MCP] Response ${status} in ${duration}ms from ${url}`);
    }

    public logError(error: Error): void {
        console.error(`[MCP] Error: ${error.name} - ${error.message}`, error);
    }

    public error(message: string, error?: unknown): void {
        console.error(`[MCP] ${message}`, error);
    }

    public logCacheHit(key: string): void {
        console.log(`[MCP] Cache hit: ${key}`);
    }

    public logCacheMiss(key: string): void {
        console.log(`[MCP] Cache miss: ${key}`);
    }
}

export class MCPConnectionError extends Error {
    public readonly details?: unknown;

    constructor(message: string, details?: unknown) {
        super(message);
        this.name = "MCPConnectionError";
        this.details = details;
    }
}

export class MCPSchemaError extends Error {
    public readonly details?: unknown;

    constructor(message: string, details?: unknown) {
        super(message);
        this.name = "MCPSchemaError";
        this.details = details;
    }
}

export class MCPService {
    private static instance: MCPService | null = null;

    private config: IMCPServiceConfig | null = null;
    private schemaCache: IEntityMetadata[] | null = null;
    private cacheExpiresAt = 0;
    private connected = false;
    private readonly logger = new MCPLogger();
    private readonly eventHandlers: Record<MCPEventName, MCPEventHandler[]> = {
        connected: [],
        disconnected: [],
        schemaRefreshed: [],
        error: []
    };

    private constructor() {}

    public static getInstance(): MCPService {
        if (!MCPService.instance) {
            MCPService.instance = new MCPService();
        }

        return MCPService.instance;
    }

    /**
     * Initializes the MCP service with connection configuration and validates server health.
     * Includes timeout protection to prevent hanging.
     */
    public async initialize(serverUrl: string, apiKey?: string): Promise<void> {
        this.config = {
            serverUrl: serverUrl.replace(/\/$/, ""),
            apiKey,
            timeout: 5000, // Reduced from 30s to 5s for faster failure
            retryAttempts: 1, // Reduced from 3 to 1 for faster failure
            retryDelay: 1000,
            cacheTimeout: 300,
            enableLogging: true
        };

        try {
            // Wrap in timeout promise to prevent hanging
            await this.withTimeout(
                this.checkHealth(),
                this.config.timeout,
                "MCP health check timed out"
            );
            this.connected = true;
            this.emit("connected");
        } catch (error) {
            this.connected = false;
            this.emit("disconnected", error);
            // Don't throw - just log and continue without MCP
            this.logger.error("Failed to initialize MCP service", error);
        }
    }

    /**
     * Wraps a promise with a timeout to prevent hanging
     */
    private withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
        return Promise.race([
            promise,
            new Promise<T>((_, reject) =>
                setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs)
            )
        ]);
    }

    /**
     * Returns the full entity schema from cache or MCP.
     */
    public async getSchema(): Promise<IEntityMetadata[]> {
        this.ensureInitialized();

        if (this.hasValidCache()) {
            this.logCacheHit("schema");
            return this.schemaCache ?? [];
        }

        this.logCacheMiss("schema");

        try {
            const response = await this.fetchWithRetry("/schema");
            const json = (await response.json()) as IMcpJsonLdCatalog;
            const transformed = this.transformJsonLdCatalog(json);
            this.updateCache(transformed);
            return transformed;
        } catch (error) {
            this.emit("error", error);

            if (this.schemaCache) {
                return this.schemaCache;
            }

            throw this.asSchemaOrConnectionError(error, "Unable to load MCP schema.");
        }
    }

    /**
     * Returns metadata for a single entity by logical name.
     */
    public async getEntityMetadata(entityName: string): Promise<IEntityMetadata> {
        this.ensureInitialized();

        const schema = await this.getSchema();
        const cachedEntity = schema.find((entity) => entity.logicalName === entityName);

        if (cachedEntity) {
            return cachedEntity;
        }

        try {
            const response = await this.fetchWithRetry(`/schema/entity/${encodeURIComponent(entityName)}`);
            const json = (await response.json()) as IMcpJsonLdEntity;
            return this.transformJsonLdEntity(json);
        } catch (error) {
            this.emit("error", error);
            throw this.asSchemaOrConnectionError(
                error,
                `Unable to load metadata for entity "${entityName}".`
            );
        }
    }

    /**
     * Forces schema cache invalidation and reload.
     */
    public async refreshSchema(): Promise<void> {
        this.invalidateCache();
        await this.getSchema();
        this.emit("schemaRefreshed");
    }

    /**
     * Indicates whether the service is currently connected.
     */
    public isConnected(): boolean {
        return this.connected;
    }

    /**
     * Clears the in-memory schema cache.
     */
    public invalidateCache(): void {
        this.schemaCache = null;
        this.cacheExpiresAt = 0;
    }

    /**
     * Subscribes to service connection or cache events.
     */
    public on(eventName: MCPEventName, handler: MCPEventHandler): void {
        this.eventHandlers[eventName].push(handler);
    }

    /**
     * Removes a previously subscribed event handler.
     */
    public off(eventName: MCPEventName, handler: MCPEventHandler): void {
        this.eventHandlers[eventName] = this.eventHandlers[eventName].filter(
            (registeredHandler) => registeredHandler !== handler
        );
    }

    private async checkHealth(): Promise<void> {
        const response = await this.fetchWithRetry("/health");
        const health = (await response.json()) as IHealthResponse;

        if (health.status && health.status.toLowerCase() !== "healthy") {
            throw new MCPConnectionError("MCP health check returned an unhealthy status.", health);
        }
    }

    private ensureInitialized(): void {
        if (!this.config) {
            throw new MCPConnectionError("MCP service has not been initialized.");
        }
    }

    private hasValidCache(): boolean {
        return Array.isArray(this.schemaCache) && Date.now() < this.cacheExpiresAt;
    }

    private updateCache(schema: IEntityMetadata[]): void {
        this.schemaCache = schema;
        this.cacheExpiresAt = Date.now() + this.getConfig().cacheTimeout * 1000;
        this.connected = true;
    }

    private emit(eventName: MCPEventName, payload?: unknown): void {
        this.eventHandlers[eventName].forEach((handler) => handler(payload));
    }

    private getConfig(): IMCPServiceConfig {
        if (!this.config) {
            throw new MCPConnectionError("MCP service configuration is unavailable.");
        }

        return this.config;
    }

    private logCacheHit(key: string): void {
        if (this.getConfig().enableLogging) {
            this.logger.logCacheHit(key);
        }
    }

    private logCacheMiss(key: string): void {
        if (this.getConfig().enableLogging) {
            this.logger.logCacheMiss(key);
        }
    }

    private async fetchWithRetry(path: string): Promise<Response> {
        const config = this.getConfig();
        const url = `${config.serverUrl}${path}`;
        let attempt = 0;
        let lastError: unknown = null;

        while (attempt < config.retryAttempts) {
            attempt += 1;

            try {
                const startedAt = Date.now();

                if (config.enableLogging) {
                    this.logger.logRequest(url, "GET");
                }

                const response = await this.fetchWithTimeout(url, {
                    headers: this.buildHeaders()
                });

                if (config.enableLogging) {
                    this.logger.logResponse(url, response.status, Date.now() - startedAt);
                }

                if (!response.ok) {
                    if (response.status === 401 || response.status === 403) {
                        throw new MCPConnectionError("MCP authentication failed.", {
                            status: response.status,
                            url
                        });
                    }

                    throw new MCPConnectionError(`MCP request failed with status ${response.status}.`, {
                        status: response.status,
                        url
                    });
                }

                return response;
            } catch (error) {
                lastError = error;
                this.connected = false;

                if (config.enableLogging && error instanceof Error) {
                    this.logger.logError(error);
                }

                if (attempt >= config.retryAttempts) {
                    break;
                }

                await this.delay(config.retryDelay * Math.pow(2, attempt - 1));
            }
        }

        throw this.asConnectionError(lastError, `MCP request failed after ${config.retryAttempts} attempts.`);
    }

    private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
        const controller = new AbortController();
        const timeoutId = globalThis.setTimeout(() => controller.abort(), this.getConfig().timeout);

        try {
            return await fetch(url, {
                ...init,
                signal: controller.signal
            });
        } catch (error) {
            if (error instanceof Error && error.name === "AbortError") {
                throw new MCPConnectionError(`MCP request timed out after ${this.getConfig().timeout}ms.`, error);
            }

            throw error;
        } finally {
            globalThis.clearTimeout(timeoutId);
        }
    }

    private buildHeaders(): HeadersInit {
        const headers: Record<string, string> = {
            Accept: "application/json"
        };

        if (this.getConfig().apiKey) {
            headers.Authorization = `Bearer ${this.getConfig().apiKey}`;
        }

        return headers;
    }

    private transformJsonLdCatalog(catalog: IMcpJsonLdCatalog): IEntityMetadata[] {
        if (!catalog || !Array.isArray(catalog.dataset)) {
            throw new MCPSchemaError("Invalid MCP schema format: dataset collection is missing.", catalog);
        }

        return catalog.dataset.map((entity) => this.transformJsonLdEntity(entity));
    }

    private transformJsonLdEntity(entity: IMcpJsonLdEntity): IEntityMetadata {
        if (!entity || !entity.name) {
            throw new MCPSchemaError("Invalid MCP entity schema: entity name is missing.", entity);
        }

        const attributes = Array.isArray(entity.variableMeasured)
            ? entity.variableMeasured.map((attribute) => this.transformJsonLdAttribute(attribute))
            : [];

        return {
            logicalName: entity.name,
            displayName: entity.alternateName ?? entity.name,
            primaryIdAttribute: `${entity.name.toLowerCase()}id`,
            primaryNameAttribute: this.determinePrimaryNameAttribute(attributes),
            attributes,
            isCustomEntity: entity.name.startsWith("brcicls_"),
            objectTypeCode: 0
        };
    }

    private transformJsonLdAttribute(attribute: IMcpJsonLdAttribute): IAttributeMetadata {
        const logicalName = attribute.propertyID ?? attribute.name;

        if (!logicalName) {
            throw new MCPSchemaError("Invalid MCP attribute schema: logical name is missing.", attribute);
        }

        return {
            logicalName,
            displayName: attribute.alternateName ?? attribute.name ?? logicalName,
            attributeType: this.mapDataType(attribute.dataType),
            isValidForRead: true,
            isSecured: false,
            requiredLevel: this.mapRequirementLevel(attribute.valueRequired, attribute.requirementLevel),
            maxLength: attribute.maxLength,
            targets: attribute.targets,
            options: this.mapOptionSet(attribute.optionSet)
        };
    }

    private mapDataType(dataType?: string): AttributeType {
        const normalized = (dataType ?? "string").toLowerCase();

        switch (normalized) {
            case "text":
                return AttributeType.Memo;
            case "integer":
            case "int":
                return AttributeType.Integer;
            case "decimal":
                return AttributeType.Decimal;
            case "double":
                return AttributeType.Double;
            case "money":
                return AttributeType.Money;
            case "datetime":
            case "date":
                return AttributeType.DateTime;
            case "boolean":
            case "bool":
                return AttributeType.Boolean;
            case "lookup":
                return AttributeType.Lookup;
            case "customer":
                return AttributeType.Customer;
            case "owner":
                return AttributeType.Owner;
            case "picklist":
                return AttributeType.Picklist;
            case "multiselectpicklist":
                return AttributeType.MultiSelectPicklist;
            case "uniqueidentifier":
            case "guid":
                return AttributeType.Uniqueidentifier;
            case "bigint":
                return AttributeType.BigInt;
            case "calc/string":
            case "email":
            case "phone":
            case "string":
            default:
                return AttributeType.String;
        }
    }

    private mapRequirementLevel(valueRequired?: boolean, requirementLevel?: string): RequirementLevel {
        if (requirementLevel) {
            const normalized = requirementLevel.toLowerCase();

            if (normalized === "systemrequired") {
                return RequirementLevel.SystemRequired;
            }

            if (normalized === "applicationrequired" || normalized === "required") {
                return RequirementLevel.ApplicationRequired;
            }

            if (normalized === "recommended") {
                return RequirementLevel.Recommended;
            }
        }

        return valueRequired ? RequirementLevel.ApplicationRequired : RequirementLevel.None;
    }

    private mapOptionSet(optionSet?: IMcpJsonLdAttribute["optionSet"]): IOptionSetValue[] | undefined {
        if (!optionSet || optionSet.length === 0) {
            return undefined;
        }

        return optionSet.map((option) => ({
            value: option.value,
            label: option.label,
            isDefault: option.isDefault,
            color: option.color
        }));
    }

    private determinePrimaryNameAttribute(attributes: IAttributeMetadata[]): string {
        const preferredAttribute = attributes.find((attribute) =>
            ["name", "title", "fullname"].includes(attribute.logicalName.toLowerCase())
        );

        return preferredAttribute?.logicalName ?? attributes[0]?.logicalName ?? "name";
    }

    private asConnectionError(error: unknown, message: string): MCPConnectionError {
        if (error instanceof MCPConnectionError) {
            return error;
        }

        return new MCPConnectionError(message, error);
    }

    private asSchemaOrConnectionError(error: unknown, message: string): Error {
        if (error instanceof MCPSchemaError || error instanceof MCPConnectionError) {
            return error;
        }

        return new MCPSchemaError(message, error);
    }

    private async delay(duration: number): Promise<void> {
        await new Promise<void>((resolve) => globalThis.setTimeout(resolve, duration));
    }
}

export const mcpService = MCPService.getInstance();

// Made with Bob
