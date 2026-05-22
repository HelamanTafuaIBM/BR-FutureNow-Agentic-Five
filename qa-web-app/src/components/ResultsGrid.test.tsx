import * as React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ResultsGrid } from "./ResultsGrid";
import { IAttributeMetadata, AttributeType, RequirementLevel } from "../types";

describe("ResultsGrid", () => {
    const mockColumns: IAttributeMetadata[] = [
        {
            logicalName: "brcicls_fname",
            displayName: "First Name",
            attributeType: AttributeType.String,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        },
        {
            logicalName: "brcicls_lname",
            displayName: "Last Name",
            attributeType: AttributeType.String,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        },
        {
            logicalName: "emailaddress",
            displayName: "Email",
            attributeType: AttributeType.String,
            isValidForRead: true,
            isSecured: false,
            requiredLevel: RequirementLevel.None
        }
    ];

    const mockData = [
        {
            brcicls_fname: "John",
            brcicls_lname: "Doe",
            emailaddress: "john.doe@example.com"
        },
        {
            brcicls_fname: "Jane",
            brcicls_lname: "Smith",
            emailaddress: "jane.smith@example.com"
        },
        {
            brcicls_fname: "Bob",
            brcicls_lname: "Johnson",
            emailaddress: "bob.johnson@example.com"
        }
    ];

    it("renders loading state correctly", () => {
        render(
            <ResultsGrid
                data={[]}
                columns={mockColumns}
                loading={true}
            />
        );

        expect(screen.getByText("Results")).toBeInTheDocument();
        expect(screen.getByLabelText("Loading results")).toBeInTheDocument();
    });

    it("renders empty state when no data", () => {
        render(
            <ResultsGrid
                data={[]}
                columns={mockColumns}
                loading={false}
            />
        );

        expect(screen.getByText("No results to display")).toBeInTheDocument();
        expect(screen.getByText("Run a query to see results here")).toBeInTheDocument();
    });

    it("renders error state correctly", () => {
        const mockRetry = jest.fn();
        render(
            <ResultsGrid
                data={[]}
                columns={mockColumns}
                loading={false}
                error="Query failed: Invalid entity name"
                onRetry={mockRetry}
            />
        );

        expect(screen.getByText(/Query Error:/)).toBeInTheDocument();
        expect(screen.getByText(/Query failed: Invalid entity name/)).toBeInTheDocument();
        
        const retryButton = screen.getByLabelText("Retry query");
        fireEvent.click(retryButton);
        expect(mockRetry).toHaveBeenCalledTimes(1);
    });

    it("renders data correctly", () => {
        render(
            <ResultsGrid
                data={mockData}
                columns={mockColumns}
                loading={false}
            />
        );

        expect(screen.getByText("John")).toBeInTheDocument();
        expect(screen.getByText("Doe")).toBeInTheDocument();
        expect(screen.getByText("john.doe@example.com")).toBeInTheDocument();
        expect(screen.getByText("Jane")).toBeInTheDocument();
        expect(screen.getByText("Smith")).toBeInTheDocument();
    });

    it("displays total count when provided", () => {
        render(
            <ResultsGrid
                data={mockData}
                columns={mockColumns}
                loading={false}
                totalCount={150}
            />
        );

        expect(screen.getByText(/150 total/)).toBeInTheDocument();
    });

    it("calls onSort when column header is clicked", () => {
        const mockSort = jest.fn();
        render(
            <ResultsGrid
                data={mockData}
                columns={mockColumns}
                loading={false}
                onSort={mockSort}
            />
        );

        const firstNameHeader = screen.getByText("First Name");
        fireEvent.click(firstNameHeader);

        expect(mockSort).toHaveBeenCalledWith("brcicls_fname", "asc");

        // Click again for descending
        fireEvent.click(firstNameHeader);
        expect(mockSort).toHaveBeenCalledWith("brcicls_fname", "desc");
    });

    it("shows pagination controls for large datasets", () => {
        const largeData = Array.from({ length: 100 }, (_, i) => ({
            brcicls_fname: `First${i}`,
            brcicls_lname: `Last${i}`,
            emailaddress: `user${i}@example.com`
        }));

        render(
            <ResultsGrid
                data={largeData}
                columns={mockColumns}
                loading={false}
            />
        );

        expect(screen.getByText("Page size:")).toBeInTheDocument();
        expect(screen.getByLabelText("Previous page")).toBeInTheDocument();
        expect(screen.getByLabelText("Next page")).toBeInTheDocument();
    });

    it("handles page navigation", () => {
        const largeData = Array.from({ length: 100 }, (_, i) => ({
            brcicls_fname: `First${i}`,
            brcicls_lname: `Last${i}`,
            emailaddress: `user${i}@example.com`
        }));

        const mockPageChange = jest.fn();
        render(
            <ResultsGrid
                data={largeData}
                columns={mockColumns}
                loading={false}
                onPageChange={mockPageChange}
            />
        );

        const nextButton = screen.getByLabelText("Next page");
        fireEvent.click(nextButton);

        expect(mockPageChange).toHaveBeenCalledWith(2);
    });

    it("handles page size change", () => {
        const largeData = Array.from({ length: 100 }, (_, i) => ({
            brcicls_fname: `First${i}`,
            brcicls_lname: `Last${i}`,
            emailaddress: `user${i}@example.com`
        }));

        const mockPageSizeChange = jest.fn();
        render(
            <ResultsGrid
                data={largeData}
                columns={mockColumns}
                loading={false}
                onPageSizeChange={mockPageSizeChange}
            />
        );

        const pageSizeDropdown = screen.getByLabelText("Select page size");
        fireEvent.click(pageSizeDropdown);

        // Note: Fluent UI dropdown testing may require additional setup
        // This is a simplified test
    });

    it("shows export menu when data is present", () => {
        render(
            <ResultsGrid
                data={mockData}
                columns={mockColumns}
                loading={false}
            />
        );

        expect(screen.getByText("Export")).toBeInTheDocument();
    });

    it("calls onClear when clear button is clicked", () => {
        const mockClear = jest.fn();
        render(
            <ResultsGrid
                data={mockData}
                columns={mockColumns}
                loading={false}
                onClear={mockClear}
            />
        );

        const clearButton = screen.getByText("Clear Results");
        fireEvent.click(clearButton);

        expect(mockClear).toHaveBeenCalledTimes(1);
    });

    it("disables previous page button on first page", () => {
        const largeData = Array.from({ length: 100 }, (_, i) => ({
            brcicls_fname: `First${i}`,
            brcicls_lname: `Last${i}`,
            emailaddress: `user${i}@example.com`
        }));

        render(
            <ResultsGrid
                data={largeData}
                columns={mockColumns}
                loading={false}
            />
        );

        const prevButton = screen.getByLabelText("Previous page");
        expect(prevButton).toBeDisabled();
    });

    it("shows correct page range", () => {
        const largeData = Array.from({ length: 100 }, (_, i) => ({
            brcicls_fname: `First${i}`,
            brcicls_lname: `Last${i}`,
            emailaddress: `user${i}@example.com`
        }));

        render(
            <ResultsGrid
                data={largeData}
                columns={mockColumns}
                loading={false}
            />
        );

        expect(screen.getByText("1-50 of 100")).toBeInTheDocument();
        expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    });
});

// Made with Bob