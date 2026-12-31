# steps that run while the site is being built; if the photos already brought in cannot be read, the build stops and the live site stays as it is
export ONNXRUNTIME_NODE_INSTALL_CUDA=skip
npm i --prefix /tmp/pt sharp@0.34 @huggingface/transformers@3 --no-audit --no-fund --silent
PHOTO_MINUTES=1 node photos/big.mjs || exit 1
node photos/names5.mjs & N=$!
SET=pk2 LIST=photos/more-in.json PHOTO_MINUTES=7 node photos/big.mjs || exit 1
SETS=pk2,pk LOOK_MINUTES=6 node photos/look.mjs
SET=pk2 node photos/thumbs.mjs
SET=pk node photos/thumbs.mjs
node photos/unpack.mjs
wait $N
exit 0
