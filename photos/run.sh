# The product photos come over from the live site in packs. If they cannot be read, the build stops and the live site stays as it is.
node photos/make.mjs || exit 1
exit 0
