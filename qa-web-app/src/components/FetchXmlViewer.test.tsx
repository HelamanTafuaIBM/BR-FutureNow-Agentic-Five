import * as React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { FetchXmlViewer } from "./FetchXmlViewer";
import * as clipboard from "../utils/clipboard";
import * as fileDownload from "../utils/fileDownload";

// Mock utilities
jest.mock("../utils/clipboard");
jest.mock("../utils/fileDownload");

const mockCopyToClipboard = clipboard.copyToClipboard as jest.MockedFunction<typeof clipboard.copyToClipboard>;
const mockDownloadFetchXml = fileDownload.downloadFetchXml as jest.MockedFunction<typeof fileDownload.downloadFetchXml>;

describe("FetchXmlViewer", () => {
    const sampleFetchXml = `<fetch distinct="false" top="50">
  <entity name="brcicls_client">
    <attribute name="brcicls_fname" />
    <attribute name="brcicls_lname" />
    <filter type="and">
      <condition attribute="brcicls_fname" operator="like" value="%John%" />
    </filter>
  </entity>
</fetch>`;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe("rendering", () => {
        it("renders with FetchXML content", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            expect(screen.getByText("FetchXML Preview")).toBeInTheDocument();
            expect(screen.getByRole("textbox", { name: /fetchxml content/i })).toBeInTheDocument();
        });

        it("displays empty state when no FetchXML provided", () => {
            render(<FetchXmlViewer fetchXml="" />);

            expect(screen.getByText("No FetchXML generated yet")).toBeInTheDocument();
        });

        it("disables buttons when FetchXML is empty", () => {
            render(<FetchXmlViewer fetchXml="" />);

            const copyButton = screen.getByRole("button", { name: /copy/i });
            const downloadButton = screen.getByRole("button", { name: /download/i });

            expect(copyButton).toBeDisabled();
            expect(downloadButton).toBeDisabled();
        });

        it("enables buttons when FetchXML is provided", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const copyButton = screen.getByRole("button", { name: /copy/i });
            const downloadButton = screen.getByRole("button", { name: /download/i });

            expect(copyButton).not.toBeDisabled();
            expect(downloadButton).not.toBeDisabled();
        });

        it("displays formatted toggle", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const toggle = screen.getByRole("switch", { name: /formatted/i });
            expect(toggle).toBeInTheDocument();
            expect(toggle).toBeChecked();
        });

        it("shows validation success for valid FetchXML", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            expect(screen.getByText("✓ Valid FetchXML")).toBeInTheDocument();
        });

        it("shows validation error for invalid XML", () => {
            const invalidXml = "<fetch><entity name='test'>";
            render(<FetchXmlViewer fetchXml={invalidXml} />);

            expect(screen.getByText("Invalid XML structure")).toBeInTheDocument();
        });

        it("shows validation error for invalid FetchXML", () => {
            const invalidFetchXml = "<root><element /></root>";
            render(<FetchXmlViewer fetchXml={invalidFetchXml} />);

            expect(screen.getByText("Invalid FetchXML format")).toBeInTheDocument();
        });
    });

    describe("format toggle", () => {
        it("displays formatted XML by default", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const content = screen.getByRole("textbox", { name: /fetchxml content/i });
            expect(content.textContent).toContain("\n");
        });

        it("switches to minified XML when toggle is off", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const toggle = screen.getByRole("switch", { name: /formatted/i });
            fireEvent.click(toggle);

            const content = screen.getByRole("textbox", { name: /fetchxml content/i });
            // Minified should have fewer newlines
            const newlineCount = (content.textContent?.match(/\n/g) || []).length;
            expect(newlineCount).toBeLessThan(5);
        });

        it("switches back to formatted when toggle is on", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const toggle = screen.getByRole("switch", { name: /formatted/i });

            // Turn off
            fireEvent.click(toggle);
            // Turn back on
            fireEvent.click(toggle);

            const content = screen.getByRole("textbox", { name: /fetchxml content/i });
            expect(content.textContent).toContain("\n");
        });
    });

    describe("copy functionality", () => {
        it("copies FetchXML to clipboard on button click", async () => {
            mockCopyToClipboard.mockResolvedValue(true);

            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const copyButton = screen.getByRole("button", { name: /copy/i });
            fireEvent.click(copyButton);

            await waitFor(() => {
                expect(mockCopyToClipboard).toHaveBeenCalled();
            });
        });

        it("shows success message after successful copy", async () => {
            mockCopyToClipboard.mockResolvedValue(true);

            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const copyButton = screen.getByRole("button", { name: /copy/i });
            fireEvent.click(copyButton);

            await waitFor(() => {
                expect(screen.getByText("FetchXML copied to clipboard")).toBeInTheDocument();
            });
        });

        it("shows error message after failed copy", async () => {
            mockCopyToClipboard.mockResolvedValue(false);

            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const copyButton = screen.getByRole("button", { name: /copy/i });
            fireEvent.click(copyButton);

            await waitFor(() => {
                expect(screen.getByText("Failed to copy to clipboard")).toBeInTheDocument();
            });
        });

        it("calls onCopySuccess callback on successful copy", async () => {
            mockCopyToClipboard.mockResolvedValue(true);
            const onCopySuccess = jest.fn();

            render(<FetchXmlViewer fetchXml={sampleFetchXml} onCopySuccess={onCopySuccess} />);

            const copyButton = screen.getByRole("button", { name: /copy/i });
            fireEvent.click(copyButton);

            await waitFor(() => {
                expect(onCopySuccess).toHaveBeenCalled();
            });
        });

        it("copies formatted XML when toggle is on", async () => {
            mockCopyToClipboard.mockResolvedValue(true);

            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const copyButton = screen.getByRole("button", { name: /copy/i });
            fireEvent.click(copyButton);

            await waitFor(() => {
                const copiedText = mockCopyToClipboard.mock.calls[0][0];
                expect(copiedText).toContain("\n");
            });
        });

        it("copies minified XML when toggle is off", async () => {
            mockCopyToClipboard.mockResolvedValue(true);

            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const toggle = screen.getByRole("switch", { name: /formatted/i });
            fireEvent.click(toggle);

            const copyButton = screen.getByRole("button", { name: /copy/i });
            fireEvent.click(copyButton);

            await waitFor(() => {
                const copiedText = mockCopyToClipboard.mock.calls[0][0];
                const newlineCount = (copiedText.match(/\n/g) || []).length;
                expect(newlineCount).toBeLessThan(5);
            });
        });
    });

    describe("download functionality", () => {
        it("downloads FetchXML on button click", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} entityName="brcicls_client" />);

            const downloadButton = screen.getByRole("button", { name: /download/i });
            fireEvent.click(downloadButton);

            expect(mockDownloadFetchXml).toHaveBeenCalledWith(
                expect.any(String),
                "brcicls_client"
            );
        });

        it("uses default entity name when not provided", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const downloadButton = screen.getByRole("button", { name: /download/i });
            fireEvent.click(downloadButton);

            expect(mockDownloadFetchXml).toHaveBeenCalledWith(
                expect.any(String),
                "query"
            );
        });

        it("calls onDownloadSuccess callback", () => {
            const onDownloadSuccess = jest.fn();

            render(
                <FetchXmlViewer
                    fetchXml={sampleFetchXml}
                    onDownloadSuccess={onDownloadSuccess}
                />
            );

            const downloadButton = screen.getByRole("button", { name: /download/i });
            fireEvent.click(downloadButton);

            expect(onDownloadSuccess).toHaveBeenCalled();
        });

        it("downloads formatted XML when toggle is on", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const downloadButton = screen.getByRole("button", { name: /download/i });
            fireEvent.click(downloadButton);

            const downloadedText = mockDownloadFetchXml.mock.calls[0][0];
            expect(downloadedText).toContain("\n");
        });

        it("downloads minified XML when toggle is off", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const toggle = screen.getByRole("switch", { name: /formatted/i });
            fireEvent.click(toggle);

            const downloadButton = screen.getByRole("button", { name: /download/i });
            fireEvent.click(downloadButton);

            const downloadedText = mockDownloadFetchXml.mock.calls[0][0];
            const newlineCount = (downloadedText.match(/\n/g) || []).length;
            expect(newlineCount).toBeLessThan(5);
        });
    });

    describe("file size display", () => {
        it("displays file size for non-empty FetchXML", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            // Should display some file size (e.g., "XXX Bytes" or "X.X KB")
            expect(screen.getByText(/bytes|kb|mb/i)).toBeInTheDocument();
        });

        it("does not display file size for empty FetchXML", () => {
            render(<FetchXmlViewer fetchXml="" />);

            expect(screen.queryByText(/bytes|kb|mb/i)).not.toBeInTheDocument();
        });
    });

    describe("accessibility", () => {
        it("has proper ARIA labels", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            expect(screen.getByLabelText("FetchXML viewer section")).toBeInTheDocument();
            expect(screen.getByLabelText("FetchXML content")).toBeInTheDocument();
            expect(screen.getByLabelText("Copy FetchXML to clipboard")).toBeInTheDocument();
            expect(screen.getByLabelText("Download FetchXML as file")).toBeInTheDocument();
        });

        it("marks content as readonly", () => {
            render(<FetchXmlViewer fetchXml={sampleFetchXml} />);

            const content = screen.getByRole("textbox", { name: /fetchxml content/i });
            expect(content).toHaveAttribute("aria-readonly", "true");
        });
    });
});

// Made with Bob