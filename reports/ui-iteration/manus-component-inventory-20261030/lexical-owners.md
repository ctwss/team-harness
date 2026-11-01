# 合并模块导出归属审计

恢复文件可能把多个模块的同名导出合并；只有原始模块号的注册和本地声明都唯一时，才能定位到相应符号。未解析项不得沿用同名的首个导出。

| 原模块 | 合并文件与导出 | 原始注册 | 恢复声明 | 状态 |
| --- | --- | --- | --- | --- |
| 909841 | 187484:default（99 同名） | [nA](/data/code/personal/research/forma/working/manus-source-recovery/decompiled/chunks/0h60ud0hds7z_.js:380688) | [nA](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:5942) | explicit-registration |
| 979173 | 187484:default（99 同名） | [AzComponent](/data/code/personal/research/forma/working/manus-source-recovery/decompiled/chunks/0h60ud0hds7z_.js:379546) | [AzComponent](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-187484.tsx:4816) | explicit-registration |
| 935106 | 21492:default（19 同名） | [ey](/data/code/personal/research/forma/working/manus-source-recovery/decompiled/chunks/0h60ud0hds7z_.js:367196) | [ey](/data/code/personal/research/forma/working/manus-source-recovery/recovered/modules/module-21492.tsx:1011) | explicit-registration |
