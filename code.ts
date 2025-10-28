// Show the UI
figma.showUI(__html__, { visible: true, width: 400, height: 50, position: { x: 2, y: 2 }});

// Listen for messages from the UI
figma.ui.onmessage = (msg) => {
  if (msg.type === "a4grid") {
    CloneSelectionInGrid();
  } else if (msg.type === "exportPDF") {
    ExportPDF(false);
  } else if (msg.type === "exportPDF_del") {
    ExportPDF(true);
  }
};

function delay(ms: number) {
    return new Promise( resolve => setTimeout(resolve, ms) );
}

function CloneSelectionInGrid ()
{
  // Get the selected label
  const label = figma.currentPage.selection[0];

  if (label == null)
  {
    figma.notify("Selectionnez d'abord une étiquette !");

  }
  else
  {
    const mmSize = 10;
    const margin = 2 * mmSize;
    const a4Width = 210 * mmSize; // A4 width in pixels (assuming 144 PPI)
    const a4Height = 297 * mmSize; // A4 height in pixels
    const labelWidth = label.width; // Convert mm to pixels (1 mm ≈ 3.7795 px at 144 PPI)
    const labelHeight = label.height;

    // Create an A4 frame
    const a4Frame = figma.createFrame();
    a4Frame.resize(a4Width, a4Height);
    a4Frame.x = 100;
    a4Frame.y = 300;
    a4Frame.name = label.name;

    // Calculate how many labels fit
    const cols = Math.floor((a4Width - margin) / labelWidth);
    const rows = Math.floor((a4Height - margin) / labelHeight);

    // const centerOffset_X = (a4Width - (cols * labelWidth)) / 2;
    // const centerOffset_Y = (a4Height - (rows * labelHeight)) / 2;

    // Duplicate and arrange labels
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const copy = label.clone();
        copy.x = col * labelWidth;
        copy.y = row * labelHeight;
        a4Frame.appendChild(copy);
      }
    }

    figma.currentPage.selection = Array(a4Frame);
  }
}

// Example function to reset
async function ExportPDF(deleteAfter : boolean)
{
// Check if a frame is selected
const selection = figma.currentPage.selection;
if (selection.length !== 1 || selection[0].type !== "FRAME") {
  figma.notify("Please select exactly one frame to export as PDF.");
} else {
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
}