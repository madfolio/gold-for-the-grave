// Original quick-play level-4 heroes. Rules are intentionally streamlined homebrew.
const HEROES = [
  {
    id:"runa", name:"Runa Ashblade", role:"Fighter · frontline",
    portrait:"runa", pronouns:"she/her", ac:18, hp:40, speed:30, hitDie:"d10", initiative:1,
    abilities:{STR:3,DEX:1,CON:3,INT:-1,WIS:1,CHA:0},
    saves:"Str +5, Dex +1, Con +5, Int −1, Wis +1, Cha +0",
    skills:"Athletics +5, Intimidation +2, Perception +3",
    background:"A veteran of merchant convoys, Runa lost a ship to the Salt Crown and has spent years protecting free-port crews. She leads from the front, never asks someone to do a thing she will not do herself, and prefers hauling the gold to speech-making.",
    resolution:"Leave the old year with fewer debts and more sailors alive.",
    attacks:[
      ["Battleaxe","Melee +5 · 1d8 + 3 slashing (one hand)"],
      ["Throwing axe","Ranged +5 · 1d6 + 3 slashing · range 20/60 ft. · two axes"]
    ],
    features:[
      ["Driving bash","Once per turn after hitting with your battleaxe, you may use your bonus action to try a shield shove. Target within 5 ft. makes a DC 13 Strength save; on failure it is pushed 5 ft. or knocked prone (choose). Requires shield."],
      ["Second wind","Once per mission, bonus action: recover 1d10 + 4 HP, up to maximum."],
      ["Action surge","Once per mission, take one additional action on your turn."],
      ["Hold the line","When an enemy willingly leaves your melee reach, you may use your reaction for one battleaxe attack, if the axe is in your hand."]
    ],
    equipment:"Mail, shield, battleaxe, two throwing axes, rope, winter cloak. Shield occupies one hand and contributes +2 AC; stowing it takes an action and leaves AC 16.",
    tactics:"Get to the carriage or gangplank. Bash the guard aside, use Action Surge to fight and take the brake, and carry chests once the front is clear."
  },
  {
    id:"edric", name:"Brother Edric Lantern", role:"Cleric · healer",
    portrait:"edric", pronouns:"he/him", ac:17, hp:31, speed:30, hitDie:"d8", initiative:0,
    abilities:{STR:1,DEX:0,CON:2,INT:0,WIS:3,CHA:1},
    saves:"Str +1, Dex +0, Con +2, Int +0, Wis +5, Cha +3",
    skills:"Medicine +5, Insight +5, Religion +2",
    background:"Once the keeper of a lonely harbour shrine, Edric watched black sails take children and fishing crews from their homes. Now he sails with the fleet, believing the living deserve their sea back. His lantern is a symbol of hope, not a puzzle key.",
    resolution:"Keep a light burning for those still at sea.",
    attacks:[
      ["Mace","Melee +3 · 1d6 + 1 bludgeoning"],
      ["Lantern beam","Spell attack +5 · range 60 ft. · 1d8 radiant, at will"]
    ],
    features:[
      ["Lantern magic (4 charges)","Spend 1 charge on any of the three actions below. Spell save DC 13, spell attack +5. Charges do not replenish during the mission."],
      ["Mending light","Action, 1 charge: one creature you touch recovers 2d8 + 3 HP, up to maximum. Can restore a creature at 0 HP."],
      ["Searing flare","Action, 1 charge: choose up to two undead within 15 ft. of you; each makes a DC 13 Wis save, taking 2d6 radiant on failure, half as much on success."],
      ["Turn the drowned","Action, 1 charge: up to three undead within 15 ft. that can see your lantern make DC 13 Wis saves. On a failure they must move away from you on their next turn and cannot attack you that turn. Does not affect a creature with total cover."],
      ["Stabilise","Action: attempt a DC 10 Medicine check to stabilise an adjacent ally at 0 HP when you have no healing left."]
    ],
    equipment:"Scale mail, shield, mace, brass lantern (spell focus), medical kit, chalk, warm cloak. Shield contributes +2 AC and takes one action to stow; without it AC 15.",
    tactics:"Stand just behind the frontline, use radiant attacks on undead, keep enough magic to revive someone in the final chase, and help move cargo after fighting."
  },
  {
    id:"fen", name:"Fen Quickwater", role:"Rogue · mobility",
    portrait:"fen", pronouns:"they/them", ac:15, hp:31, speed:30, hitDie:"d8", initiative:3,
    abilities:{STR:0,DEX:3,CON:2,INT:1,WIS:0,CHA:1},
    saves:"Str +0, Dex +5, Con +2, Int +3, Wis +0, Cha +1",
    skills:"Acrobatics +5, Stealth +7, Sleight of Hand +5, Perception +2, thieves' tools +5",
    background:"Fen earned a living running cargo along the coast before the pirates imposed their tolls. They know how to move unseen, how to get a crate through a crowd and, above all, how to keep moving when a plan changes.",
    resolution:"Make an honest fortune — or at least an honest attempt.",
    attacks:[
      ["Shortsword","Melee +5 · 1d6 + 3 piercing"],
      ["Dagger","Melee or ranged +5 · 1d4 + 3 piercing · thrown 20/60 ft."],
      ["Hand crossbow","Ranged +5 · 1d6 + 3 piercing · range 30/120 ft.; requires a free hand to reload; 20 bolts"]
    ],
    features:[
      ["Precision strike","Once per turn, add 2d6 damage when you hit with a dagger, shortsword or crossbow if you have advantage or an active ally is within 5 ft. of the target, and you do not have disadvantage."],
      ["Quick step","Bonus action on your turn: Dash (extra movement), Disengage (no opportunity attacks this turn), or Hide when there is suitable cover."],
      ["Boarding specialist","Once per scene, gain advantage on one Acrobatics or Athletics check to board or halt the moving carriage, climb rigging or reach a skiff. Declare before rolling."],
      ["Quick hands","Once per turn, you can use your bonus action (instead of Quick Step) to interact with an additional chest adjacent to you. Normal hand/carrying limits still apply."]
    ],
    equipment:"Studded leather, shortsword, two daggers, hand crossbow and 20 bolts, rope and hook, thieves’ tools.",
    tactics:"Run past the guards rather than trade attacks in the doorway. Leap onto the coach, stop it and hand a chest to an ally. Use precision strike on larger foes."
  },
  {
    id:"iona", name:"Captain Iona Ward", role:"Paladin · protector",
    portrait:"iona", pronouns:"she/her", ac:18, hp:36, speed:30, hitDie:"d10", initiative:0,
    abilities:{STR:3,DEX:0,CON:2,INT:0,WIS:1,CHA:2},
    saves:"Str +3, Dex +0, Con +2, Int +0, Wis +3, Cha +4",
    skills:"Athletics +5, Persuasion +4, Insight +3",
    background:"Retired from the watch of a free port, Iona took up the charter when the coast finally united. She regards a pirate's stolen gold as a claim for all the people it was taken from. She is steadfast, practical and happiest when the plan has a clear objective.",
    resolution:"Return every member of the crew to a safe shore.",
    attacks:[
      ["Longsword","Melee +5 · 1d8 + 3 slashing, one hand"],
      ["Javelin","Melee or thrown +5 · 1d6 + 3 piercing · range 30/120 ft. · two javelins"]
    ],
    features:[
      ["Radiant strike","Twice per mission, when your melee weapon attack hits, add 2d6 radiant damage. Decide after the hit; no extra action."],
      ["Guard a companion","Once per round as a reaction when an ally within 5 ft. is hit, reduce the damage to that ally by 1d6 + 2 (minimum 0). Requires you to be conscious and able to reach them."],
      ["Healing hands","You have a pool of 12 HP per mission. Action, touch one creature: restore any number of remaining points from the pool, then reduce the pool by that amount. Can restore someone at 0 HP."],
      ["Stand firm","You have advantage on one Strength save per encounter against being pulled, pushed or knocked prone. Declare before rolling."]
    ],
    equipment:"Brigandine, shield, longsword, two javelins, warm cloak, charter seal. Shield is +2 AC and occupies one hand; stowing it takes an action and leaves AC 16.",
    tactics:"Keep the strongest foe busy while allies recover the gold. Save a radiant strike for the pirate king and use your healing pool as emergency aid."
  },
  {
    id:"siv", name:"Siv Stormglass", role:"Wizard · area control",
    portrait:"siv", pronouns:"she/her", ac:14, hp:27, speed:30, hitDie:"d6", initiative:2,
    abilities:{STR:-1,DEX:2,CON:2,INT:3,WIS:1,CHA:0},
    saves:"Str −1, Dex +2, Con +2, Int +5, Wis +3, Cha +0",
    skills:"Arcana +5, Investigation +5, History +5",
    background:"Siv studied weather magic to help fishing ships sail the northern coast. After seeing the deathless fleet sail through a storm, she signed on to the coalition's strike crew. Her spells are made for crowded docks and violent weather.",
    resolution:"Learn a spell that can bring every lost ship home.",
    attacks:[
      ["Storm spark","Spell attack +5 · range 60 ft. · 1d10 lightning, at will"],
      ["Staff","Melee +1 · 1d6 − 1 bludgeoning (minimum 1), one hand"]
    ],
    features:[
      ["Storm magic (4 charges)","Spend 1 charge on any spell below. Spell save DC 13, spell attack +5. Charges do not replenish during the mission. Cantrip Storm Spark is free."],
      ["Thunder shove","Action, 1 charge: a 10 ft. radius centred on a point within 15 ft. of you. Creatures other than you in the area make DC 13 Con saves, taking 2d8 thunder and being pushed 10 ft. away from the centre on failure, half damage and no push on success. Allies are affected."],
      ["Frost slick","Action, 1 charge: a 10 ft. radius within 60 ft. Each creature in area makes DC 13 Dex save, 2d6 cold on failure, half on success. On failure its speed is reduced by 10 ft. until your next turn. Allies are affected."],
      ["Ember lance","Action, 1 charge: spell attack +5 versus one creature within 60 ft.; 3d6 fire on hit."],
      ["Gale ward","Reaction, 1 charge when hit by an attack: +4 AC against that attack only, potentially making it miss."]
    ],
    equipment:"Stormglass staff (spell focus), leather travelling coat, spellbook, rope, waterproof case. Your AC 14 already includes an ongoing protective ward.",
    tactics:"Aim area magic at a horde without catching allies. Push a deckhand off the brake or clear the gangplank, then use ranged sparks while the others carry cargo."
  },
  {
    id:"torren", name:"Torren Reed", role:"Ranger · marksman",
    portrait:"torren", pronouns:"he/him", ac:16, hp:36, speed:30, hitDie:"d10", initiative:3,
    abilities:{STR:1,DEX:3,CON:2,INT:0,WIS:2,CHA:-1},
    saves:"Str +3, Dex +5, Con +2, Int +0, Wis +2, Cha −1",
    skills:"Perception +4, Survival +4, Athletics +3, Stealth +5, water vehicles +4",
    background:"A former coastal pilot and hunter, Torren knows how to read a ship's movement and keep a smaller boat steady in the harbour chop. He joined the raid because no free port can thrive while the dead patrol its sea.",
    resolution:"Spend the next winter on a coast where the living can sail.",
    attacks:[
      ["Longbow","Ranged +5 · 1d8 + 3 piercing · 150/600 ft.; two hands, 20 arrows"],
      ["Shortsword","Melee +5 · 1d6 + 3 piercing"],
      ["Dagger","Melee or thrown +5 · 1d4 + 3 piercing · 20/60 ft."]
    ],
    features:[
      ["Mark the target","Once per scene as a bonus action, choose a foe you can see within 90 ft. For the next 3 rounds, your first weapon hit against that foe each turn deals +1d6 damage. If it falls, the mark ends; no transfer."],
      ["Split shot","Once per mission, use your action to make two longbow attacks against two different targets. Each uses one arrow and a separate attack roll."],
      ["Harbour pilot","You have advantage on the first water-vehicle or Survival check you make toward the skiff chase or controlling a ship in each scene."],
      ["Field dressing","Once per mission, action: touch one creature and restore 1d6 + 2 HP, up to maximum. Can raise a creature at 0 HP."]
    ],
    equipment:"Reinforced leather and sea-green coat, longbow and 20 arrows, shortsword, dagger, rope, field dressing.",
    tactics:"Remove the driver or dangerous officer from range, use the marked attack against the king, and lead the skiff pursuit if the ship has cast off."
  }
];
if (typeof module !== "undefined" && module.exports) module.exports = HEROES;
if (typeof globalThis !== "undefined") globalThis.HEROES = HEROES;
