"use strict";
// For VS Code npm tsc being able to watch for changes (auto compile), the folder must be openned.
// In terminal, use this command: npx tsc --watch
// ---------------------------------------------------------
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
// Show the UI
figma.showUI(__html__, { visible: true, width: 400, height: 100, position: { x: 2, y: 2 } });
// Listen for messages from the UI
figma.ui.onmessage = (msg) => {
    if (msg.type === "a4grid") {
        CloneSelectionInGrid();
    }
    else if (msg.type === "exportPDF") {
        ExportPDF(false);
    }
    else if (msg.type === "exportPDF_del") {
        ExportPDF(true);
    }
};
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
function CloneSelectionInGrid() {
    // Get the selected label
    const label = figma.currentPage.selection[0];
    if (label == null) {
        figma.notify("Selectionnez d'abord une étiquette !");
    }
    else {
        const mmSize = 10;
        const margin = 3 * mmSize;
        const a4Width = 210 * mmSize; // A4 width in pixels (assuming 144 PPI)
        const a4Height = 297 * mmSize; // A4 height in pixels
        const w = label.width; // Convert mm to pixels (1 mm ≈ 3.7795 px at 144 PPI)
        const h = label.height;
        // Create an A4 frame
        const a4Frame = figma.createFrame();
        a4Frame.resize(a4Width, a4Height);
        a4Frame.x = 100;
        a4Frame.y = 300;
        a4Frame.name = label.name;
        // ---- Try both orientations ----
        const normal = computeGrid(a4Width, a4Height, w, h, margin);
        const rotated = computeGrid(a4Width, a4Height, h, w, margin);
        // ---- Pick best option ----
        const useRotation = rotated.total > normal.total;
        const cols = useRotation ? rotated.cols : normal.cols;
        const rows = useRotation ? rotated.rows : normal.rows;
        const finalW = useRotation ? h : w;
        const finalH = useRotation ? w : h;
        // ---- Centering ----
        const contentW = cols * finalW;
        const contentH = rows * finalH;
        const offsetX = (a4Width - contentW) / 2;
        const offsetY = (a4Height - contentH) / 2;
        // ---- Clone & place ----
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const copy = label.clone();
                copy.x = offsetX + col * finalW;
                copy.y = offsetY + row * finalH;
                if (useRotation) {
                    copy.rotation = 90;
                    copy.y += finalH;
                }
                a4Frame.appendChild(copy);
            }
        }
        figma.currentPage.selection = Array(a4Frame);
    }
}
function computeGrid(containerW, containerH, itemW, itemH, margin) {
    const usableW = containerW - margin * 2;
    const usableH = containerH - margin * 2;
    const cols = Math.floor(usableW / itemW);
    const rows = Math.floor(usableH / itemH);
    return {
        cols,
        rows,
        total: cols * rows
    };
}
// Example function to reset
function ExportPDF(deleteAfter) {
    return __awaiter(this, void 0, void 0, function* () {
        // Check if a frame is selected
        const selection = figma.currentPage.selection;
        if (selection.length !== 1 || selection[0].type !== "FRAME") {
            figma.notify("Please select exactly one frame to export as PDF.");
        }
        else {
            const frame = selection[0];
            // Export the frame to PDF
            frame.exportAsync({ format: "PDF" })
                .then((pdfBytes) => {
                // Send the PDF bytes to the UI
                figma.ui.postMessage({
                    type: "exported-pdf",
                    data: Array.from(pdfBytes), // Convert Uint8Array to a regular array for postMessage
                    name: frame.name
                });
                if (deleteAfter) {
                    frame.remove();
                }
            })
                .catch((err) => {
                figma.notify("❌ Failed to export PDF: " + err.message);
                // figma.closePlugin();
            });
        }
    });
}
