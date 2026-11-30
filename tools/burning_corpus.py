# -*- coding: utf-8 -*-
"""THE BURNING SCRIPT'S CORPUS (v11.71). Source text for tools/gen_burning.py; ships with nothing.

Every passage here is compiled into verified Malbolge programs and the game reads it ONLY through the machine
(live/src/burning.js). The plans and the papers are drawn from the game's own data at build time
(_out/claude-v1171/export_corpus.mjs -> corpus.json); what is below is the authored part: the augurs' book, the
pretenders' manifestos, the Assize's ordo and the Bureau's tariff. Plain ASCII: the fragments are cut on words.

Why each is in the burning script at all is in live/src/burning.js's header: every reason runs back to the
stanchions.
"""

# ---------------------------------------------------------------------------
# 1. THE AUGURS' BOOK. A spent stanchion read again says something nobody knows in advance; the augurs grade its
#    legibility (clear, clouded, dark) and read the omen kept for that seal and that grade.
# ---------------------------------------------------------------------------
OMENS = {
    'material': {
        'clear': 'The burnt post still spells. The steppe will carry you: the grass bends the way you ride.',
        'clouded': 'Half the letters stand. The road is the road; neither the sky nor the grass will help or hinder.',
        'dark': 'Nothing legible. The augur covers the post with a cloak and will not say what she saw in it.',
    },
    'fire': {
        'clear': 'The cinders spell your name in order. The Wastes owe you one cool hour, and will pay it.',
        'clouded': 'Some words, some slag. The heat keeps its own counsel this crossing.',
        'dark': 'The post reads as ash reads. Ride hard and do not stop where the ground is soft.',
    },
    'frost': {
        'clear': 'The rime keeps its letters. Your breath will not freeze in your beard on this plane.',
        'clouded': 'The frost took the vowels. The cold is neither friend nor enemy to you here.',
        'dark': 'White on white. The augur says only that the ice remembers being read, and minds.',
    },
    'shadow': {
        'clear': 'In the dark the burnt words glow. Something here has decided to let you pass.',
        'clouded': 'The shadow reads back half of it, and keeps the half that mattered.',
        'dark': 'The post is blank where it was cut. That is the worst omen the Umbral augurs know.',
    },
    'verdant': {
        'clear': 'The moss has grown into the letters and kept them. The green will close behind you, not before.',
        'clouded': 'Roots through the words. The wood is busy with itself and will not notice you.',
        'dark': 'The post is all bark again. Do not take what grows here without asking first.',
    },
    'caverns': {
        'clear': 'The echo reads it back true. The deep will give you one wall to put your back against.',
        'clouded': 'The echo argues with the post. Count your torches twice down here.',
        'dark': 'Not even an echo. The miners would turn round at an omen like this, and they are miners.',
    },
    'bureau': {
        'clear': 'The burnt post is still in order, stamped and countersigned. The Bureau will expedite you.',
        'clouded': 'Pending. The augur files it under pending, which in the Bureau is an omen of its own.',
        'dark': 'The form has been withdrawn. The augur says there is a form for that, and it has been withdrawn.',
    },
    'nodes': {
        'clear': 'The lattice reads the burnt text back in every direction at once, and agrees with itself.',
        'clouded': 'Two readings, out of phase. The Nodes have not yet decided what you are.',
        'dark': 'The lattice returns no reading at all, which the augurs say has happened four times.',
    },
    'seal': {
        'clear': 'The Seal reads its own burnt post and lets it stand. You are expected.',
        'clouded': 'The Seal reads it and says nothing. Expected, then, but not welcome.',
        'dark': 'The Seal burns the post a second time. Nobody here has ever seen it do that.',
    },
}

# ---------------------------------------------------------------------------
# 3. THE PRETENDERS' MANIFESTOS. Pugachev issued manifestos as Peter III; these are cut in the Seal's own script
#    because only the Seal writes in it. Read clean when a rising rises; the villages hear the burnt reading.
# ---------------------------------------------------------------------------
MANIFESTOS = [
    'By the grace of the Seal and my own blood, I am returned. Every serf of the march is free from this day. Bring me your scythes and I will bring you the great houses.',
    'To the herders, the charcoal-burners and the nest-folk alike: the houses took your grass and called it a parcel. I give it back. Ride with me and keep what you take.',
    'I did not die. The houses buried an empty coffin and sat on the Seat themselves. Here is my hand and here is the old seal. Judge which of us is lying.',
    'No quarterage, no levy, no Bureau. A man owes his horse and his hearth and nothing else. Whoever pays a tithe after this day pays it to a thief.',
    'The kraals and the villages are one people under one sky. The walls were built against both of you. Come down from the hills; the walls are coming down.',
    'I have seen the Assize from the inside and it is nine old men and a ledger. Burn the ledger and the nine will run. I have done it before.',
    'Whoever brings me the head of a tax-farmer will have his land. Whoever brings me a tax-farmer alive will have his land and his horse.',
    'They will tell you I am a deserter. I deserted them. I came back to you. That is the whole of my crime and I will answer for it to nobody here.',
    'Every forge in the hills is mine from today. Every smith who works for me works for himself. The houses will meet iron they paid for and do not own.',
    'Let the boggarts and the gnolls hear this too: I make no difference between a cave and a cottage. Both are robbed by the same lords.',
    'The Seal is mine by right and the stanchions know it. Read them: they say my name, burnt or whole. The houses are afraid to read them twice.',
    'I promise you nothing but this: that the men who rode over your fields will learn what it is to have a field ridden over. That is enough for a spring.',
]

# ---------------------------------------------------------------------------
# 6. THE ASSIZE'S ORDO. Read whenever the houses sit in council; the council sits as long as the reading burns.
# ---------------------------------------------------------------------------
ORDO = [
    'The doors are barred and the Seal is set upon the table. No house speaks before the Seal is read.',
    'Let the warden read the cause: whether the one who sits the Seat has lost the field, or let the country rise.',
    'Let every house that holds ground stand in its place. A house that holds none may watch and may not vote.',
    'Let the houses at feud say so, and the houses bound by blood or oath say so. Then let the rest be weighed.',
    'The weighing is by power and nothing else. A loud house counts for its men and not for its voice.',
    'If the half are against the Seat, the Seat is empty. If the two parts in three, the ground goes with it.',
    'Whoever is unseated keeps the life and the name. The Assize takes the Seat, and the ground if it takes the ground.',
    'The doors are opened and the reading is burnt. What was read here cannot be read again by anybody.',
]

# ---------------------------------------------------------------------------
# 4. THE BUREAU'S TARIFF. The Ostlers' Guild surcharges, as rates the Bureau will not let a clerk amend: per stage,
#    "percent of the mount's price + flat", in the order of bureaucracy.TARIFF_ORDER. These are the numbers the
#    guild has charged since v1.x (bureaucracy.js); the machine now prints them, and the guild reads them from it.
# ---------------------------------------------------------------------------
TARIFF = [('quarterage', 35, 2), ('entryfine', 25, 1)]

# ---------------------------------------------------------------------------
# 5. THE PAPERS OF A HORSE. The Guild's papers for each saddle, drawn from data.js at build time by this template.
# ---------------------------------------------------------------------------
ARCANA_WORD = {'verdure': 'the green', 'ember': 'the ember', 'rime': 'the rime', 'umbra': 'the shadow', 'aether': 'the lattice'}


def papers_for(m):
    """The Guild's papers for one mount. Plain words; the gen cuts them into fragments."""
    breed = ARCANA_WORD.get(m.get('arcana') or '', 'no arcanum')
    return ('Guild papers for %s: tier %d, %s gait, bred to %s. Entered in the book and sealed in the script.'
            % (m['name'], int(m.get('tier') or 0), m.get('gait') or 'even', breed))


# ---------------------------------------------------------------------------
# 2. THE WRIGHTS' PLANS. Each plan's caption, from fortcraft's own name and provenance.
# ---------------------------------------------------------------------------
def caption_for(p):
    return 'Plan of %s, as the wrights drew it: north up, gate H, towers O, keep @, ditch =.' % p['name']
