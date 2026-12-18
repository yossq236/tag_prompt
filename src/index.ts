import { app } from '/scripts/app.js';
import type { ComfyExtension } from '@comfyorg/comfyui-frontend-types';
import { Editor } from './editor';

const extension: ComfyExtension = {
    name: 'yossq236.TagPromptNode',
    setup: async (_app) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.type = 'text/css';
        link.href = '/extensions/tag_prompt/assets/index.css';
        document.head.appendChild(link);
    },
    getCustomWidgets: async (_app) => {
        return {
            'YOSSQ236-CUSTOM-EDITOR': (node, inputName, inputData, _app, _widgetName) => {
                const editor = document.createElement('yossq236-custom-editor-element') as Editor;
                const widget = node.addDOMWidget(inputName, inputData[0], editor, {
                    getValue: () => {
                        // console.log('getValue called');
                        return editor.state;
                    },
                    setValue: (newValue) => {
                        // console.log('setValue called : ' + newValue);
                        editor.state = newValue;
                    },
                });
                return {widget: widget};
            }
        }
    },
};

app.registerExtension(extension);
