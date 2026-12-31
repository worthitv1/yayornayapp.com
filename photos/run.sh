# steps that run while the site is being built; none of them can stop the site from going live
export ONNXRUNTIME_NODE_INSTALL_CUDA=skip
npm i --prefix /tmp/pt sharp@0.34 @huggingface/transformers@3 --no-audit --no-fund --silent
PHOTO_MINUTES=5 node photos/big.mjs
node photos/unpack.mjs
node photos/names3.mjs & A=$!
LOOK_MINUTES=10 node photos/look.mjs
wait $A
exit 0
