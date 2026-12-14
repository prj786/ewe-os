<script>
  // A Lucide glyph in an .ewe-icon box (app.css: .ewe-glyph centres it and
  // sizes it to the box). `size`: "", "xs", "sm", "lg", "xl", "2xl".
  export let cp;
  export let size = "";
  export let cls = "";
</script>

<span class="ewe-icon ewe-glyph {size ? `ewe-icon--${size}` : ''} {cls}" aria-hidden="true"><i>{String.fromCodePoint(cp)}</i></span>
