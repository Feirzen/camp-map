/* Camp Map: slow-changing rules and guides. Plain words, no em dashes. */
window.CM_CONTENT = {
  agencies: {
    BLM: {
      name: "BLM land", short: "BLM", fill: "#F0C98A", line: "#B8782A",
      verdict: "Yes, camp here", camp: "yes", fee: "Free", stay: "14 days",
      fire: "Rings when allowed",
      rules: "Free dispersed camping is allowed on BLM land in Utah unless a sign says otherwise. No permits or passes. Stay limit is 14 days, then move about 25 miles away. Use spots that already look used and stay about 200 ft from water.",
      link: "https://www.blm.gov/utah/fact-sheet/blm-utah-dispersed-camping"
    },
    USFS: {
      name: "National Forest", short: "Forest", fill: "#B9D3A8", line: "#4F7A45",
      verdict: "Yes, camp here", camp: "yes", fee: "Free", stay: "14 days",
      fire: "Rings when allowed",
      rules: "Dispersed camping is allowed in most of the forest, usually up to 14 days. A few busy canyons near the Wasatch Front only allow camping in campgrounds or marked sites, so watch for signs at the canyon mouth. Pack out everything.",
      link: "https://www.fs.usda.gov/r04/uinta-wasatch-cache/alerts"
    },
    SITLA: {
      name: "State trust land", short: "Trust land", fill: "#CFC6EE", line: "#6A5BB5",
      verdict: "Yes, but no open fires", camp: "yes", fee: "Free", stay: "15 days",
      fire: "No open fires",
      rules: "Camping is allowed on most Utah trust land for up to 15 days in a row. Some sections have a 7-day limit or are closed. Open campfires and fireworks are not allowed. No trash pickup, so pack it all out.",
      link: "https://trustlands.utah.gov/trust-lands-and-you/"
    },
    NPS: {
      name: "National Park land", short: "Park", fill: "#E8B4A0", line: "#A8492A",
      verdict: "Campgrounds only", camp: "no", fee: "Entry fee", stay: "Varies",
      fire: "Campground rings only",
      rules: "No dispersed camping. Stay in the park's campgrounds or get a backcountry permit. Dogs are usually not allowed on park trails.",
      link: "https://www.nps.gov/state/ut/index.htm"
    },
    USP: {
      name: "State park", short: "State park", fill: "#A9D4D0", line: "#2F7F79",
      verdict: "Campgrounds only", camp: "no", fee: "Day use fee", stay: "Varies",
      fire: "Campground rings only",
      rules: "Camping only in the park's campground, usually reservable. Dogs are allowed in most Utah state parks on a leash.",
      link: "https://stateparks.utah.gov/"
    },
    UDWR: {
      name: "Wildlife area", short: "Wildlife area", fill: "#D7E3A3", line: "#7A8A2E",
      verdict: "Check the sign", camp: "maybe", fee: "Usually free", stay: "Varies",
      fire: "Check the sign",
      rules: "Wildlife management areas have their own rules. Many close in winter and spring to protect deer and elk. Read the sign at the entrance before setting up camp.",
      link: "https://wildlife.utah.gov/wma.html"
    },
    OTHER: {
      name: "Other public land", short: "Public", fill: "#DDD3C3", line: "#8C8070",
      verdict: "Check the rules", camp: "maybe", fee: "Unknown", stay: "Unknown",
      fire: "Unknown",
      rules: "This is public land run by another agency (like Reclamation or the military). Camping rules vary a lot. Ask me to look into it before you go.",
      link: ""
    },
    NONE: {
      name: "Private or unmapped", short: "Private", fill: "transparent", line: "#8C8070",
      verdict: "Don't camp here", camp: "no", fee: "", stay: "",
      fire: "",
      rules: "This spot isn't public land on the map, so treat it as private. Find a colored area nearby instead.",
      link: ""
    }
  },

  guides: [
    { id: "bears", title: "Bears", icon: "paw", body: `
<p>Utah only has <b>black bears</b>. They're shy and attacks are rare, but they love camp food. Most trouble starts with a snack left out.</p>
<h4>At camp</h4>
<ul>
<li>Keep food, trash, coolers, and anything that smells (toothpaste, sunscreen, dog food) <b>locked in the car</b> or a bear canister. Never in the tent.</li>
<li>Cook and eat away from where you sleep, and clean up right after.</li>
<li>Don't leave the dog's food bowl out overnight.</li>
</ul>
<h4>If you see one</h4>
<ul>
<li>Stay calm and don't run. Stand tall, talk loud, and back away slowly.</li>
<li>Keep the dog close and leashed. A barking dog can pull a bear toward you.</li>
<li>If it comes at you, yell, wave, and throw things. With black bears you <b>fight back</b>, you don't play dead.</li>
<li>Bear spray works great. Keep it on you, not in the tent.</li>
</ul>
<p>Report any bear in a campground to the camp host or Utah DWR. Before a trip, ask me and I'll check recent sightings for that exact area.</p>` },

    { id: "fire", title: "Campfires", icon: "flame", body: `
<p>Fire rules change through the summer, so the stage on the day you camp is what counts.</p>
<h4>The stages</h4>
<ul>
<li><b>No restrictions:</b> fires are OK. Use an existing ring if there is one.</li>
<li><b>Stage 1:</b> fires only in built rings at campgrounds or fire pits the agency lists. No smoking outside cars.</li>
<li><b>Stage 2:</b> no campfires at all, even in rings. Propane stoves with an on/off valve are usually fine.</li>
</ul>
<h4>Always</h4>
<ul>
<li>Fireworks are banned on public land.</li>
<li>No open fires on state trust land, ever.</li>
<li>Put it out cold: drown it, stir it, drown it again, then feel for heat.</li>
</ul>
<p>Check <a href="https://utahfireinfo.gov" target="_blank" rel="noopener">utahfireinfo.gov</a> before you go, or just ask me when you pick a spot.</p>` },

    { id: "dispersed", title: "Free camping 101", icon: "tent", body: `
<p>Dispersed camping means camping outside a campground on public land. It's free, but there are no toilets, water, or trash cans.</p>
<ul>
<li>Pick a spot that's already been used (flat, bare dirt, maybe a fire ring). Don't make a new one.</li>
<li>Stay about 200 ft from lakes and streams.</li>
<li>Pack out all trash, including toilet paper.</li>
<li>Bathroom: dig a hole 6 to 8 inches deep, 200 ft from water and camp, then cover it.</li>
<li>Stay limits depend on the land color: BLM 14 days, Forest usually 14, trust land 15.</li>
<li>Bring all your water, or a filter if there's a creek.</li>
</ul>` },

    { id: "dogs", title: "Dogs", icon: "paw", body: `
<ul>
<li><b>BLM and National Forest:</b> dogs are welcome. Leash them in campgrounds, trailheads, and anywhere busy.</li>
<li><b>National parks:</b> dogs are mostly limited to roads and campgrounds, not trails.</li>
<li><b>Moose</b> live in the Uintas and the Wasatch. They hate dogs and are more dangerous than bears up close. Keep a big gap.</li>
<li>Bring extra water. Desert sand and slickrock get hot enough to burn paws.</li>
<li>Watch for foxtails (grass seeds) in summer and check paws and ears at night.</li>
<li>Skip warm stagnant ponds. Toxic algae shows up in Utah lakes most summers.</li>
</ul>` },

    { id: "civic", title: "Roads for the Civic", icon: "car", body: `
<ul>
<li><b>Paved:</b> no problem.</li>
<li><b>Graded dirt:</b> usually fine when dry. Go slow on washboard.</li>
<li><b>Rough:</b> rocks, ruts, or high center. Skip it.</li>
<li><b>4WD:</b> not happening.</li>
</ul>
<p>Utah clay turns to grease after rain, even on graded roads. If it rained in the last day or two, stay on pavement or gravel. If a road starts getting worse, turn around early while you still have room.</p>` },

    { id: "hotsprings", title: "Hot springs", icon: "hot", body: `
<ul>
<li>Keep your head above water. Rare brain-eating amoebas can live in warm natural water, and they get in through the nose.</li>
<li>Go early on a weekday. Popular pools like Fifth Water get packed on weekends.</li>
<li>Some people soak nude even though it's illegal in Utah, mostly after dark.</li>
<li>Glass bottles are a bad idea around pools. Pack out everything.</li>
<li>Dogs: keep dogs out of the pools and don't let them drink the water. The Forest Service also says to avoid the algae on pool sides and bottoms.</li>
<li>In winter the trail to a spring can be icy. Microspikes help a ton.</li>
</ul>` },

    { id: "checklist", title: "Trip checklist", icon: "check", body: `
<h4>The night before</h4>
<ul>
<li>Ask me to check fire restrictions, closures, snow, and recent bear sightings for the spot.</li>
<li>Save the area for offline in Layers.</li>
<li>Check the weather on the spot's card, especially the low at night.</li>
<li>Fill the gas tank. Mountain towns are far apart.</li>
</ul>
<h4>Pack</h4>
<ul>
<li>Water (a gallon per person per day, plus the dog's), filter if there's a creek</li>
<li>Bear spray, headlamps, first aid kit</li>
<li>Trash bags, trowel, toilet paper bag</li>
<li>Bucket or jug to drown the fire</li>
<li>Dog: leash, food, bowl, jacket if it's cold, booties for hot rock</li>
<li>Warm layers. Utah mountains drop 30+ degrees at night.</li>
</ul>` },

    { id: "colors", title: "What the colors mean", icon: "land", body: `
<ul class="legend">
<li><span style="background:#F0C98A;border-color:#B8782A"></span><b>BLM</b> free camping, 14 days</li>
<li><span style="background:#B9D3A8;border-color:#4F7A45"></span><b>National Forest</b> free camping, usually 14 days</li>
<li><span style="background:#CFC6EE;border-color:#6A5BB5"></span><b>State trust land</b> camping OK, no open fires</li>
<li><span style="background:#A9D4D0;border-color:#2F7F79"></span><b>State park</b> campgrounds only</li>
<li><span style="background:#E8B4A0;border-color:#A8492A"></span><b>National park</b> campgrounds only</li>
<li><span style="background:#D7E3A3;border-color:#7A8A2E"></span><b>Wildlife area</b> check the sign</li>
<li><span style="background:transparent;border-color:#8C8070"></span><b>No color</b> private, don't camp</li>
</ul>
<p>Tap anywhere on the map and I'll tell you whose land it is and what's allowed.</p>` }
  ]
};
