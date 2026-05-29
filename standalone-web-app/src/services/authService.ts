/**
 * Authentication Service
 * 
 * Handles Microsoft authentication using MSAL for Dynamics 365/Dataverse access.
 * Provides login, logout, and token acquisition functionality.
 */

import {
    PublicClientApplication,
    AccountInfo,
    AuthenticationResult,
    InteractionRequiredAuthError,
    SilentRequest,
} from "@azure/msal-browser";
import { msalConfig, loginRequest, tokenRequest } from "../config/authConfig";

/**
 * Singleton MSAL instance
 */
let msalInstance: PublicClientApplication | null = null;

/**
 * Initialize the MSAL instance
 */
export async function initializeMsal(): Promise<PublicClientApplication> {
    if (!msalInstance) {
        msalInstance = new PublicClientApplication(msalConfig);
        await msalInstance.initialize();
    }
    return msalInstance;
}

/**
 * Get the current MSAL instance
 */
export function getMsalInstance(): PublicClientApplication {
    if (!msalInstance) {
        throw new Error("MSAL not initialized. Call initializeMsal() first.");
    }
    return msalInstance;
}

/**
 * Get the currently signed-in account
 */
export function getAccount(): AccountInfo | null {
    const msal = getMsalInstance();
    const accounts = msal.getAllAccounts();
    
    if (accounts.length === 0) {
        return null;
    }
    
    // Return the first account (in a real app, you might want to handle multiple accounts)
    return accounts[0];
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
    return getAccount() !== null;
}

/**
 * Sign in using popup
 */
export async function signIn(): Promise<AuthenticationResult> {
    const msal = getMsalInstance();
    
    try {
        const response = await msal.loginPopup(loginRequest);
        console.log("[Auth] Login successful:", response.account?.username);
        return response;
    } catch (error) {
        console.error("[Auth] Login failed:", error);
        throw error;
    }
}

/**
 * Sign out
 */
export async function signOut(): Promise<void> {
    const msal = getMsalInstance();
    const account = getAccount();
    
    if (!account) {
        console.warn("[Auth] No account to sign out");
        return;
    }
    
    try {
        await msal.logoutPopup({
            account,
            postLogoutRedirectUri: msalConfig.auth.postLogoutRedirectUri,
        });
        console.log("[Auth] Logout successful");
    } catch (error) {
        console.error("[Auth] Logout failed:", error);
        throw error;
    }
}

/**
 * Acquire access token silently (from cache or refresh token)
 * Falls back to interactive login if silent acquisition fails
 */
export async function getAccessToken(): Promise<string> {
    const msal = getMsalInstance();
    const account = getAccount();
    
    if (!account) {
        throw new Error("No account found. Please sign in first.");
    }
    
    const request: SilentRequest = {
        ...tokenRequest,
        account,
    };
    
    try {
        // Try to acquire token silently
        const response = await msal.acquireTokenSilent(request);
        console.log("[Auth] Token acquired silently");
        return response.accessToken;
    } catch (error) {
        console.warn("[Auth] Silent token acquisition failed:", error);
        
        // If silent acquisition fails due to interaction required, fall back to popup
        if (error instanceof InteractionRequiredAuthError) {
            try {
                const response = await msal.acquireTokenPopup(request);
                console.log("[Auth] Token acquired via popup");
                return response.accessToken;
            } catch (popupError) {
                console.error("[Auth] Token acquisition via popup failed:", popupError);
                throw popupError;
            }
        }
        
        throw error;
    }
}

/**
 * Get user information
 */
export function getUserInfo(): {
    username: string;
    name: string;
    email: string;
} | null {
    const account = getAccount();
    
    if (!account) {
        return null;
    }
    
    return {
        username: account.username,
        name: account.name || account.username,
        email: account.username,
    };
}

/**
 * Handle redirect promise on app load
 * This is necessary to handle the redirect response after login
 */
export async function handleRedirectPromise(): Promise<AuthenticationResult | null> {
    const msal = getMsalInstance();
    
    try {
        const response = await msal.handleRedirectPromise();
        if (response) {
            console.log("[Auth] Redirect handled successfully:", response.account?.username);
        }
        return response;
    } catch (error) {
        console.error("[Auth] Error handling redirect:", error);
        throw error;
    }
}

// Made with Bob