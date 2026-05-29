import { IInputs, IOutputs } from "./generated/ManifestTypes";
import * as React from "react";

import { AdvancedFindControl, IAdvancedFindControlProps } from "../src/components/AdvancedFindControl";
import { ErrorBoundary } from "../src/components/ErrorBoundary";

export class AdvancedFind implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private notifyOutputChanged: () => void = () => undefined;

    /**
     * Empty constructor.
     */
    constructor() {}

    /**
     * Initializes the control instance.
     */
    public init(
        context: ComponentFramework.Context<IInputs>,
        notifyOutputChanged: () => void,
        state: ComponentFramework.Dictionary
    ): void {
        void context;
        void state;
        this.notifyOutputChanged = notifyOutputChanged;
    }

    /**
     * Called when any value in the property bag has changed.
     * Wrapped in ErrorBoundary to prevent crashes from propagating to Canvas App.
     */
    public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
        const props: IAdvancedFindControlProps = {
            context,
            entityName: context.parameters.entityName.raw ?? undefined,
            defaultView: context.parameters.defaultView.raw ?? undefined
        };

        return React.createElement(
            ErrorBoundary,
            null,
            React.createElement(AdvancedFindControl, props)
        );
    }

    /**
     * Returns outputs to the framework.
     */
    public getOutputs(): IOutputs {
        return {};
    }

    /**
     * Cleanup before the control is removed from the DOM.
     */
    public destroy(): void {
        this.notifyOutputChanged = () => undefined;
    }
}

// Made with Bob
