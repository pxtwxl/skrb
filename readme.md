# Skrb ✦

**Skrb** is a lightweight, performant, and highly interactive whiteboard application inspired by Excalidraw. Built using modern web technologies, it allows you to quickly sketch diagrams, draw freehand, and create complex visual boards natively in your browser.

---

## 🚀 Features

- **Rich Drawing Tools**: Draw rectangles, ellipses, diamonds, lines, arrows, and completely freehand shapes.
- **Advanced Text Editing**: Integrated inline text editor that scales automatically when resized, supports multi-line text, and includes extensive alignment capabilities (Left, Center, Right).
- **Infinite Canvas**: Seamlessly zoom and pan around an infinite canvas using your mouse, trackpad, or dedicated Hand Tool.
- **Dynamic Selection & Transformation**: Easily select single or multiple elements to drag, scale (with perfect aspect-ratio options), and rotate them along custom pivot points.
- **Extensive Styling Properties**: Fully customize each drawn shape with varying stroke colors, fill colors, stroke widths, stroke styles (solid, dashed, dotted), and opacities. 
- **High-Fidelity Exports**: Export your masterpiece safely passing all modern browser security requirements. Skrb guarantees high-resolution PNG snapshots with padded bounding boxes and seamless SVG vector exports. 
- **Image Integration**: Import images locally and scale them dynamically across your workspace.
- **Robust History Management**: Integrated Undo and Redo features so you never lose your progress.
- **Dark Mode Aesthetic**: Comes right out of the box with a sleek, eye-friendly dark design and pastel color palette specifically tuned for long diagramming sessions.

## 🛠️ Tech Stack

- **Framework**: [Vite](https://vitejs.dev/) - For ultra-fast development and optimized production builds.
- **Core Engine**: HTML5 `<canvas>` powered by entirely custom Vanilla JavaScript. 
- **Architecture**: Decoupled module architecture utilizing an internal `EventBus` to handle seamless state management across dozens of independent Tool Managers, Canvas Engines, and UI elements.
- **Styling**: Vanilla CSS3 focusing on custom CSS variables for easy theming and rapid fluid transitions.

## ⚙️ Development & Installation

Since Skrb operates with Vite, getting started locally is blazing fast! 

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### running locally

1. **Install dependencies:**
   \`\`\`bash
   npm install
   \`\`\`
2. **Start the development server:**
   \`\`\`bash
   npm run dev
   \`\`\`
3. **Build for production:**
   \`\`\`bash
   npm run build
   \`\`\`

## 📚 How to Use

- **V**: Select Tool (Click & drag elements, grab handles to scale, or use the top pivot to rotate).
- **P**: Pen Tool (Draw freehand strokes on the board).
- **L**: Line Tool (Click and drag to draw straight lines).
- **A**: Arrow Tool (Draw arrows connecting ideas).
- **R**: Rectangle Tool.
- **O**: Ellipse Tool.
- **D**: Diamond Tool.
- **T**: Text Tool (Click anywhere to begin typing, double click an existing text element to edit).
- **E**: Eraser Tool (Hover click to immediately delete objects).
- **H**: Hand Tool (Enables canvas panning. You can also hold Spacebar or Middle-Click at any time!).

*Feel free to mix and match colors using the dynamic property panel that appears whenever an object is highlighted!*
