/**
 * Authentication Configuration for Microsoft Dynamics 365 / Dataverse
 * 
 * This configuration uses MSAL (Microsoft Authentication Library) to authenticate
 * users with Azure AD and obtain access tokens for Dataverse API calls.
 */

import { Configuration, PopupRequest } from "@azure/msal-browser";

/**
 * Configuration object to be passed to MSAL instance on creation.
 * For a full list of MSAL.js configuration parameters, visit:
 * https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-browser/docs/configuration.md
 */

// Environment variables (these should be set in .env file or environment)
const DYNAMICS_URL = import.meta.env.VITE_DYNAMICS_URL || "https://orgaec674b5.api.crm.dynamics.com";
const CLIENT_ID = import.meta.env.VITE_AZURE_CLIENT_ID || "YOUR_CLIENT_ID_HERE";
const TENANT_ID = import.meta.env.VITE_AZURE_TENANT_ID || "common";
const REDIRECT_URI = import.meta.env.VITE_REDIRECT_URI || window.location.origin;

/**
 * MSAL Configuration
 */
export const msalConfig: Configuration = {
    auth: {
        clientId: CLIENT_ID, // Application (client) ID from Azure AD app registration
        authority: `https://login.microsoftonline.com/${TENANT_ID}`, // Directory (tenant) ID or "common"
        redirectUri: REDIRECT_URI, // Must match redirect URI in Azure AD app registration
        postLogoutRedirectUri: REDIRECT_URI, // Where to redirect after logout
    },
    cache: {
        cacheLocation: "sessionStorage", // "sessionStorage" or "localStorage"
    },
    system: {
        loggerOptions: {
            loggerCallback: (level, message, containsPii) => {
                if (containsPii) {
                    return;
                }
                switch (level) {
                    case 0: // Error
                        console.error(message);
                        return;
                    case 1: // Warning
                        console.warn(message);
                        return;
                    case 2: // Info
                        console.info(message);
                        return;
                    case 3: // Verbose
                        console.debug(message);
                        return;
                }
            },
        },
    },
};

/**
 * Scopes for Dataverse API access
 * The scope format is: {Dynamics URL}/.default
 * This requests all permissions that the app has been granted in Azure AD
 */
export const loginRequest: PopupRequest = {
    scopes: [`${DYNAMICS_URL}/.default`],
    prompt: "select_account", // Forces account selection on login
};

/**
 * Scopes for silent token acquisition
 */
export const tokenRequest = {
    scopes: [`${DYNAMICS_URL}/.default`],
    forceRefresh: false, // Set to true to skip cache and force refresh
};

/**
 * Dataverse API configuration
 */
export const dataverseConfig = {
    apiUrl: DYNAMICS_URL,
    apiVersion: "9.2", // Dataverse Web API version
    maxPageSize: 5000, // Maximum records per page
};

/**
 * Helper to check if authentication is properly configured
 */
export function isAuthConfigured(): boolean {
    return CLIENT_ID !== "YOUR_CLIENT_ID_HERE" && CLIENT_ID.length > 0;
}

/**
 * Helper to get the full Web API URL
 */
export function getWebApiUrl(): string {
    return `${dataverseConfig.apiUrl}/api/data/v${dataverseConfig.apiVersion}`;
}

// Made with Bob