# steps that run while the site is being built; if the photos already brought in cannot be read, the build stops and the live site stays as it is
export ONNXRUNTIME_NODE_INSTALL_CUDA=skip
npm i --prefix /tmp/pt sharp@0.34 @huggingface/transformers@3 --no-audit --no-fund --silent
PHOTO_MINUTES=2 node photos/big.mjs || exit 1
( SET=pk2 LIST=photos/more-in.json PHOTO_MINUTES=6 node photos/big.mjs; node photos/names4.mjs ) & A=$!
node photos/unpack.mjs
node photos/thumbs.mjs
LOOK_MINUTES=9 node photos/look.mjs
wait $A
exit 0
