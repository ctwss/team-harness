# 合并模块导出归属审计

恢复文件可能把多个模块的同名导出合并；只有原始模块号的注册和本地声明都唯一时，才能定位到相应符号。未解析项不得沿用同名的首个导出。

| 原模块 | 合并文件与导出 | 原始注册 | 恢复声明 | 状态 |
| --- | --- | --- | --- | --- |
| 969221 | 187484:default（99 同名） | [nJ](/data/code/personal/research/forma/working/manus-source-recovery/decompiled/chunks/0h60ud0hds7z_.js:381943) | [nJ](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:6384) | explicit-registration |
