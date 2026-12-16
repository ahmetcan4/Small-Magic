# The game's type

- **IM FELL French Canon** (`IMFeFC*.ttf`): shipped exactly as Igino Marini made them. The licence reserves the name
  "IM FELL French Canon", so the files are not cut down or converted.
- **Alegreya, Alegreya Sans, Alegreya Sans SC** (`*.woff2`): cut down to the Latin letters, punctuation, arrows and
  signs the game uses, with every OpenType feature and Alegreya's weight axis kept, and stored as WOFF2. That is
  291 KB in place of 1.38 MB. Their licence reserves no name. Made from the Google Fonts TTFs (in this repo's history
  before Sprint 1) with fontTools
  (`pip install fonttools brotli`):

```sh
U="U+0000-00FF,U+0100-024F,U+0259,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0300-036F,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20CF,U+2100-214F,U+2150-218F,U+2190-21FF,U+2200-22FF,U+25A0-25FF,U+2600-26FF,U+FB00-FB06,U+FEFF,U+FFFD"
for f in "Alegreya[wght]" "Alegreya-Italic[wght]" "AlegreyaSans-Medium" "AlegreyaSansSC-Medium"; do
  pyftsubset "$f.ttf" --unicodes="$U" --layout-features='*' --flavor=woff2 --output-file="$f.woff2" \
    --name-IDs='*' --name-legacy --name-languages='*' --notdef-outline --glyph-names
done
```

All are under the SIL Open Font License 1.1: `IMFELL-OFL.txt`, `Alegreya-OFL.txt`, `AlegreyaSans-OFL.txt`.
