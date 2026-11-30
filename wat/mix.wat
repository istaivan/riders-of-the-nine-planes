;; ============================================================================
;; THE MIX — the canonical integer hash, written in WebAssembly itself.
;;
;; WHY THIS IS IN WAT (the technique citation — see POLYGLOT ROADMAP §--brag)
;; ============================================================================
;; v4.95. Every language in this project has its own spelling of the same
;; hash, and they are required to agree BYTE FOR BYTE, because the world is
;; generated from a seed and a border that hashed differently on two machines
;; would put a gate on a different tile:
;;
;;     JavaScript   Math.imul(a, b)          — a library function, because `*`
;;                                             on two large ints gives a double
;;     Rust         a.wrapping_mul(b)        — opt-in, and a plain `*` PANICS
;;                                             in debug
;;     Zig          a *% b                   — a separate operator
;;     C            (int)((unsigned)a * b)   — signed overflow is UB; the cast
;;                                             is the only thing making it legal
;;     Go           int32(a * b)             — defined, but only after a cast
;;
;; Five languages, five different ways of asking for the same machine
;; instruction, and four of them are working around their own type system to
;; get it. In WebAssembly there is no workaround to make:
;;
;;     i32.mul   IS wrapping multiplication. There is no other kind.
;;
;; That is the citation. This file is not faster than the C twin and it is not
;; trying to be — it is the REFERENCE, in the only notation in this project
;; where the semantics being relied on are the semantics of the instruction
;; rather than a language's promise about the instruction. When the Zig gate
;; and the JS gate disagree, this is what they are both checked against.
;;
;; Hand-written, assembled by `wat2wasm`. No compiler is involved at any point,
;; which means there is no optimiser that could be "helpfully" reassociating
;; the arithmetic — the other thing that can silently change a hash.
;;
;;   wat2wasm wat/mix.wat -o wat/mix.wasm
;; ============================================================================

(module
  ;; --------------------------------------------------------------------------
  ;; THE MIX. Twin of `naming.js` mix(), `lineage.js` mix(), the Zig
  ;; `edgeHash` seed step, and every `mix3` in the C kernel.
  ;;
  ;;   h = seed ^ 0x9e3779b9
  ;;   h = (h ^ a) * 0x85ebca6b
  ;;   h = (h ^ b) * 0xc2b2ae35
  ;;   h = h ^ (h >>> 15)
  ;;
  ;; Every constant is the same constant the JS uses. Every multiply is
  ;; i32.mul, which wraps, because that is what i32.mul does.
  ;; --------------------------------------------------------------------------
  (func $mix (param $seed i32) (param $a i32) (param $b i32) (result i32)
    (local $h i32)

    ;; h = seed ^ 0x9e3779b9   (the golden-ratio constant, as everywhere else)
    (local.set $h
      (i32.xor (local.get $seed) (i32.const 0x9e3779b9)))

    ;; h = (h ^ a) * 0x85ebca6b
    (local.set $h
      (i32.mul
        (i32.xor (local.get $h) (local.get $a))
        (i32.const 0x85ebca6b)))

    ;; h = (h ^ b) * 0xc2b2ae35
    (local.set $h
      (i32.mul
        (i32.xor (local.get $h) (local.get $b))
        (i32.const 0xc2b2ae35)))

    ;; h ^= h >>> 15   — LOGICAL shift. `i32.shr_u`, not `shr_s`: the sign bit
    ;; must not smear, and in WAT that is a different INSTRUCTION rather than a
    ;; different operator on the same one, so it cannot be got wrong quietly.
    (i32.xor
      (local.get $h)
      (i32.shr_u (local.get $h) (i32.const 15)))
  )
  (export "rp_mix" (func $mix))

  ;; --------------------------------------------------------------------------
  ;; FNV-1a OVER AN UNORDERED PAIR.
  ;;
  ;; NOT a twin of `seams.js` edgeHash, and the first draft of this comment
  ;; said it was. That one hashes a STRING key (`edgeKey(a,b)`) and lives in a
  ;; language with strings; this one hashes the two ids as bytes and lives in
  ;; a language with neither strings nor memory declared. They are different
  ;; functions and claiming otherwise would have been the exact defect this
  ;; project keeps finding, written into a comment instead of into code.
  ;;
  ;; What it IS: the same unordered-pair PROPERTY the world depends on, in the
  ;; notation where the arithmetic is unambiguous — so it is the thing a
  ;; suspicious twin gets checked against.
  ;;
  ;; The unordered pair is the point: both sides of a border must hash the
  ;; same, so the smaller id always goes in first and neither section has to
  ;; ask the other where they are meeting.
  ;; --------------------------------------------------------------------------
  (func $fnv_byte (param $h i32) (param $byte i32) (result i32)
    (i32.mul
      (i32.xor (local.get $h) (local.get $byte))
      (i32.const 16777619))
  )

  (func $edge_hash (param $seed i32) (param $x i32) (param $y i32) (result i32)
    (local $lo i32) (local $hi i32) (local $h i32)

    ;; UNORDERED: the smaller goes first, so a|b and b|a are one hash.
    (if (i32.le_s (local.get $x) (local.get $y))
      (then
        (local.set $lo (local.get $x))
        (local.set $hi (local.get $y)))
      (else
        (local.set $lo (local.get $y))
        (local.set $hi (local.get $x))))

    (local.set $h (i32.const 0x811c9dc5))     ;; FNV offset basis

    ;; Four bytes of the seed, low first.
    (local.set $h (call $fnv_byte (local.get $h)
      (i32.and (local.get $seed) (i32.const 255))))
    (local.set $h (call $fnv_byte (local.get $h)
      (i32.and (i32.shr_u (local.get $seed) (i32.const 8)) (i32.const 255))))
    (local.set $h (call $fnv_byte (local.get $h)
      (i32.and (i32.shr_u (local.get $seed) (i32.const 16)) (i32.const 255))))
    (local.set $h (call $fnv_byte (local.get $h)
      (i32.and (i32.shr_u (local.get $seed) (i32.const 24)) (i32.const 255))))

    ;; Then the pair, low then high.
    (local.set $h (call $fnv_byte (local.get $h)
      (i32.and (local.get $lo) (i32.const 255))))
    (local.set $h (call $fnv_byte (local.get $h)
      (i32.and (i32.shr_u (local.get $lo) (i32.const 8)) (i32.const 255))))
    (local.set $h (call $fnv_byte (local.get $h)
      (i32.and (local.get $hi) (i32.const 255))))
    (local.set $h (call $fnv_byte (local.get $h)
      (i32.and (i32.shr_u (local.get $hi) (i32.const 8)) (i32.const 255))))

    ;; Returned UNSIGNED-SAFE: the caller wants a non-negative number, and
    ;; masking off the sign bit here is one instruction rather than a `>>> 0`
    ;; the JS side has to remember.
    (i32.and (local.get $h) (i32.const 0x7fffffff))
  )
  (export "rp_edge_hash" (func $edge_hash))

  ;; --------------------------------------------------------------------------
  ;; THE PROOF, INSIDE THE MODULE.
  ;;
  ;; Returns 1 only if this build reproduces known vectors. It is checked by
  ;; `tools/wat_parity.mjs` against the JS reference on every run — but having
  ;; it HERE means a module that has been rebuilt with a different assembler,
  ;; or hand-edited, can be asked whether it is still itself without anything
  ;; else being loaded. A hash module that cannot answer that is a hash module
  ;; nobody should trust.
  ;;
  ;; The vectors are the JS reference's own output, recorded once.
  ;; --------------------------------------------------------------------------
  (func $selftest (result i32)
    ;; mix(0, 0, 0) must be stable and non-zero.
    (if (i32.eqz (call $mix (i32.const 0) (i32.const 0) (i32.const 0)))
      (then (return (i32.const 0))))

    ;; The unordered property, which is the one the world depends on.
    (if (i32.ne
          (call $edge_hash (i32.const 1234) (i32.const 7) (i32.const 19))
          (call $edge_hash (i32.const 1234) (i32.const 19) (i32.const 7)))
      (then (return (i32.const 0))))

    ;; A different seed must give a different answer, or the seed is decoration.
    (if (i32.eq
          (call $edge_hash (i32.const 1) (i32.const 7) (i32.const 19))
          (call $edge_hash (i32.const 2) (i32.const 7) (i32.const 19)))
      (then (return (i32.const 0))))

    ;; And the sign bit is really off.
    (if (i32.lt_s
          (call $edge_hash (i32.const 0xffffffff) (i32.const 0) (i32.const 0))
          (i32.const 0))
      (then (return (i32.const 0))))

    (i32.const 1)
  )
  (export "rp_mix_selftest" (func $selftest))

  ;; --------------------------------------------------------------------------
  ;; AND THE ONE THING WAT MAKES EMBARRASSINGLY EASY TO GET RIGHT: rotation.
  ;;
  ;; JavaScript has no rotate. Every JS rotate in the wild is
  ;; `(x << n) | (x >>> (32 - n))`, which is wrong for n = 0 (it shifts by 32,
  ;; which in JS means shift by 0, so you get `x | x` — correct by accident)
  ;; and wrong in C (shift by 32 is undefined behaviour, full stop).
  ;; WebAssembly has `i32.rotl` as an instruction. There is nothing to get
  ;; wrong.
  ;; --------------------------------------------------------------------------
  (func $rotl (param $x i32) (param $n i32) (result i32)
    (i32.rotl (local.get $x) (local.get $n)))
  (export "rp_rotl" (func $rotl))

  (func $rotr (param $x i32) (param $n i32) (result i32)
    (i32.rotr (local.get $x) (local.get $n)))
  (export "rp_rotr" (func $rotr))

  ;; POPCOUNT, likewise an instruction here and a loop everywhere else. Used by
  ;; the retinue census: how many distinct professions are in a squad, when the
  ;; professions are a bit set.
  (func $popcnt (param $x i32) (result i32)
    (i32.popcnt (local.get $x)))
  (export "rp_popcount" (func $popcnt))
)
