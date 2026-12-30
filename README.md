# EEPL for Moderon Logic

This extension provides support for EEPL (Easy Embedded systems Programming Language). And include Packages and Target Devices for Moderon.

Support, Compiler, Debugger, Simulator, Flasher and code browsing.

## Features

- Download and Install Toolchain for EEPL (Compiler, Simulator, Flasher, GDB Server, STD Packages, Target Devices, Source Examples, Templates);
- Moderon Logic sidebar with a project explorer, quick actions and current settings;
- English and Russian interface for the Moderon Logic sidebar and editor title bar;
- Detailed Moderon Logic editor title bar icons with language-aware tooltips;
- Resizable Moderon Logic sidebar sections with remembered proportions;
- Automatic enabling of VS Code Auto Update after installing Moderon Logic from a VSIX;
- Syntax highlighting
- Integration for run Build, Flashing and Debugger
- Install packages
- Settings for Build, Flashing and Debugger


## Moderon Logic sidebar

After installation, the **Moderon Logic** icon appears in the VS Code Activity Bar. The panel is split into three areas:

- **Explorer** — project folders and files. Folders expand on demand, files open in the editor, and the active file can be revealed. The toolbar starts with **Save all**, followed by reveal, collapse and refresh actions and the interface language switch.
- **Tools** — primary actions **Flash to target** and **Compile**, followed by **Simulator**, **Boot loader** (labelled **Загрузчик** in Russian), **Create new project** and **Create new project from example**. Below the dashed **In development** divider are compact, faded **Attach and start Debug** and **Flash and start Debug** buttons with an “in development” tooltip; they currently keep their existing commands. The **More** menu contains **Packages**, **Install toolchain**, **Create new project**, **Create new project from example**, **Drop debugger** and **Clear artifacts cache**.
- **Settings** — current target device, toolchain, build preset and flash port. Click a row to change the corresponding setting, or open the full extension settings at `@ext:Retrograd-Studios.moderon-logic`.

The globe button in the Explorer header changes the sidebar language: **Auto (follow VS Code)**, **English**, or **Русский**. The choice is remembered. All sidebar labels, tooltips, empty states and the **More** menu are translated; the original command dialogs of the extension and the VS Code Settings page keep their existing language.

Drag the border between **Explorer**, **Tools** and **Settings** to change the height of the sections. When the pointer is over a border, the cursor changes to a vertical resize cursor (↕) and the border is highlighted; dragging moves only the two sections next to that border, keeping the third one unchanged. Each section keeps a minimum height so it cannot collapse completely. The proportions are saved in the VS Code profile and restored the next time the sidebar opens; the default split is one third for Explorer, one quarter for Tools and the remaining part for Settings. The chosen layout is shared by both interface languages.

### Editor title bar

When an EEPL file is open, the editor title bar shows the Moderon Logic actions. The main actions come first: **Build and Flash to Target**, **Compile project**, **Run Simulator** and **Open Boot loader** (tooltip **Открыть загрузчик** in Russian). On their right, after a vertical divider with spacing, are the in-development **Attach and start Debug** and **Flash and start Debug** actions with faded icons. Each action uses a larger, more detailed icon that matches its sidebar action, with separate dark and light theme variants.

The title bar tooltips follow the sidebar language setting (**Auto**, **English** or **Русский**) and update as soon as the language is changed. The buttons invoke the original extension commands; only their presentation is customized.

### Auto update

VS Code disables automatic updates and pins an extension when it is installed from a VSIX file. On the first launch after a Moderon Logic VSIX installation, the extension enables VS Code's per-extension **Auto Update** option for itself when automatic extension updates are enabled in VS Code. This uses a VS Code internal command, so the behavior may change in future VS Code releases. If you turn **Auto Update** off for Moderon Logic in the Extensions view, the extension respects that choice for the current installation; installing a newer VSIX enables it again.

Enabling Auto Update allows VS Code to replace the locally installed build with a newer version from the extension gallery when one is available.




## In developing

- Language Server
- code completion with imports insertion
- go to definition, implementation, type definition
- find all references, workspace symbol search, symbol renaming
- types and documentation on hover
- inlay hints for types and parameter names
- semantic syntax highlighting
- a lot of assists (code actions)
- apply suggestions from errors


## Quick start

1. Install the [moderon-logic extension].
2. Type [command] (Ctrl+Shift+P) "EEPL: Install toolchain".
3. Type [command] "EEPL: Create new project" or "EEPL: Create project from example" to Create project.
3. Select Target Device/Platform: Click to "Select Target" in Status Bar at bottom.
4. Open source file *.es and Click one of the icon in Menu of Editor (right top): "Build, Flash and start Debug", "Build and Flash to Target", "Run Simulator" or "Compile project".
5. **Enjoy!**


[moderon-logic extension]: https://marketplace.visualstudio.com/items?itemName=Retrograd-Studios.moderon-logic
[command]: https://code.visualstudio.com/docs/getstarted/tips-and-tricks#_getting-started



## Known Issues



## Release Notes




**Enjoy!**
