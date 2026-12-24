// Quests arrive on your phone. Three threads run at once:
//   story: chapters written for your character, ending in the Big City      style: endless challenges for your fighting style      gig: quick paid jobs
// To add a character, add it to CHARS in data.js, a look in js/models.js, and a story here.
import { MOBS, ZONES, NODE_KIND, TIER_SKILL, TIER_LEVEL, tierZone, matName, skillLevelOf, xpAt, mobXp } from './data.js';

const LV = [1, 7, 12, 22, 30, 43, 62, 90, 95];
const k = (w, n) => ({ k: 'kill', w, n }), get = (w, n) => ({ k: 'gather', w, n }), go = (w) => ({ k: 'visit', w, n: 1 }), box = (n) => ({ k: 'chest', n }), em = (w, n) => ({ k: 'emote', w, n }), make = (n) => ({ k: 'craft', n }), cook = (n) => ({ k: 'cook', n }), throne = (n) => ({ k: 'throne', n });
const C = (title, msg, done, ...goals) => ({ title, msg, done, goals });
// Two versions of everyone: who you side with decides which story you live.
const FARM = {
  farmerjoe: { from: 'Uncle Vern', ch: [
    C('Morning chores', 'Mornin. Mud Nuggets in the bean field again. Five of em. Coffee is on.', 'Good work. Coffee was decaf. Sorry.', k('mudling', 5)),
    C('Fence is down', 'Need oak for the fence. And the hogs that knocked it down are still out there lookin proud.', 'That fence will hold till Thursday.', get('w1', 6), k('boar', 5)),
    C('Work socks', 'Sock Bandits hit the clothesline. A man cannot farm barefoot. I tried it in \u201988.', 'Both feet covered. Life is good.', k('bandit', 7), box(1)),
    C('Letter from the city', 'Some outfit called Synergy wants to buy the farm. Take a look at Windy Mill, see if they put a sign up. Then wolves.', 'There was a sign. Was. Good.', go('mill'), k('wolf', 7)),
    C('Tractor parts', 'Tractor needs iron. The plant shut in 2009 but the night shift never got told. They still got the parts. And the attitude.', 'She started first try. I wept. Do not tell nobody.', get('o2', 6), k('wight', 8)),
    C('County fair', 'Big Buck Randy won Best in Show. He is not a cow. He is not even entered.', 'Ribbon is back where it belongs. On your aunt.', k('antlerjaw', 1)),
    C('Where the interns come from', 'Them frozen interns are who keeps sendin the letters. Go on up to Lake Effect and answer in person.', 'No more letters. One postcard. It said sorry.', k('revenant', 9), go('spire')),
    C('City folk', 'Lord Skidmark runs the last toll road before the city. Get through him and we can tell them bankers no to their face.', 'I seen you on the news. You waved wrong. Proud of you.', k('morgrave', 1), em('wave', 1)) ] },
  farmerjo: { from: 'Aunt Peg', ch: [
    C('Before breakfast', 'Hon, Mud Nuggets got in the strawberries. Five. I would shoo em but I am in my good slippers.', 'Pie at noon. You earned the corner piece.', k('mudling', 5)),
    C('Egg money', 'The geese have taken the henhouse. Hostage situation. And get copper, the weathervane fell on Vern.', 'Hens are free. Vern is fine. Weathervane is bent like Vern.', k('goose', 6), get('o1', 6)),
    C('Laundry day', 'Sock Bandits. In MY yard. In broad daylight. Take the big spoon.', 'Got my socks and my spoon back. Spoon is bent. Good.', k('bandit', 7), box(1)),
    C('Potluck', 'Ten hot dishes for the church, hon. Then wolves, they can smell a casserole for miles.', 'Not a noodle left. Pastor asked for the recipe. It is soup and hope.', cook(10), k('wolf', 7)),
    C('Quilt thread', 'I need spider silk for the quilt. The armpit kind. It is stretchy, hon, do not make that face.', 'Won second place. First was a deer. We will discuss the deer.', k('spider', 9)),
    C('Bank visit', 'Bank says the farm is worth more as a parking lot. The golems made of potholes would agree. Go disagree.', 'Bank called back. Very polite now.', k('golem', 8)),
    C('Taco night', 'That dragon has been landin in the county and callin itself dinner. Show it dinner.', 'Biggest taco night in three counties.', k('drake', 1)),
    C('Give her a piece of my mind', 'The Ice Queen of HR signed every one of them letters. Take her this pie. Then take her down.', 'She ate the pie. Asked if we were hiring. We are not.', k('queen', 1), throne(20)) ] },
  emoguy: { from: 'Raven (bass player)', ch: [
    C('Band practice is ruined', 'Mud Nuggets oozed all over my amp. Go make them feel something.', 'ok that riff you did mid-fight? thats the single.', k('mudling', 5)),
    C('Drumsticks', 'Our drummer snapped both sticks being dramatic. Oak. And boars trashed the merch table.', 'he cried. good tears.', get('w1', 6), k('boar', 5)),
    C('Who took the eyeliner', 'The Sock Bandits stole the ENTIRE stash. We play in an hour. I look rested.', 'we are smudged once more.', k('bandit', 7), box(1)),
    C('Album cover shoot', 'Leaning Stones, up in the Northwoods. Overcast. Do not smile. Then wolves, for the b-side howls.', 'the photographer wept and quit. perfect.', go('stones'), k('wolf', 7)),
    C('Nobody understands us', 'Except the Night Shift Zombies. They bought 0 tickets though. Go talk to them. With violence.', 'they get it now.', k('wight', 7), k('spider', 5)),
    C('Opening act', 'Big Buck Randy got booked over us. A DEER. Handle it.', 'the slot is ours. randy sent an apology. in hoofprint.', k('antlerjaw', 1)),
    C('World tour (one stop)', 'Lake Effect country. The Cold Shoulder. Its the most us venue on earth.', 'three people came. two were strays. best night of my life.', go('spire'), k('stalker', 10)),
    C('Final encore', 'Lord Skidmark says our genre is dead. Play him the loud one.', 'we are not a phase.', k('morgrave', 1), em('bow', 1)) ] },
  emogirl: { from: 'xX_Lilith_Xx', ch: [
    C('Unfollow them all', 'The Mud Nuggets left a mean comment on my poem. All of them. Same one.', 'ratio complete.', k('mudling', 5)),
    C('Main character walk', 'I need moody footage. Copper for the jewelry, boars for the conflict.', '40k views. mostly my mom.', get('o1', 6), k('boar', 5)),
    C('Doxxed by bandits', 'Sock Bandits leaked my diary. The CHAPTER about the lunch lady. End them.', 'every page back. one had notes. good notes.', k('bandit', 7), box(1)),
    C('Zero reception', 'Go find The Awkward Silence. I want to know what no notifications feels like.', 'horrible. ten out of ten.', go('hush'), k('wolf', 7)),
    C('New pet era', 'Armpit Spiders are so misunderstood. Except these ones. These ones understood exactly.', 'named one Gerard.', k('spider', 9)),
    C('Cancel the dragon', 'Hot Sauce Imps are stanning that Taco Tuesday Dragon. Start with the fans.', 'the fandom has collapsed.', k('imp', 9), go('vent')),
    C('Ice queen vs ice queen', 'The interns up north say their boss is colder than me. Collect evidence. And coldsilver.', 'she wishes.', k('revenant', 8), get('o4', 5)),
    C('Delete her account', 'The Ice Queen of HR scheduled me for a "quick chat". No.', 'she blocked ME?? iconic loss.', k('queen', 1), em('dance', 1)) ] },
  gymbro: { from: 'Chad (spotter)', ch: [
    C('Warm-up set', 'BRO. Five Mud Nuggets. Three sets. Do not skip legs. The legs are the whole WAR bro.', 'LIGHT WEIGHT BABY', k('mudling', 5)),
    C('Protein run', 'Boars bro. BOARS. Its basically free range gains. And a fish for omegas.', 'I could cry. I did. Cardio.', k('boar', 6), get('f1', 5)),
    C('They stole the gym towels', 'Sock Bandits hit the lockers. They took SOCKS bro. Mid deadlift.', 'dry feet. full heart.', k('bandit', 7), box(1)),
    C('Meal prep Sunday', 'Cook ten meals. Same meal. Ten times. Thats discipline bro. Then chase wolves for HIIT.', 'tastes like nothing. perfect.', cook(10), k('wolf', 7)),
    C('Leg day', 'Spiders have EIGHT legs bro. Imagine their leg day. Go learn from them.', 'respect the spiders. still beat them tho.', k('spider', 9)),
    C('Deadlift a golem', 'Pothole Golems. Free weights that fight back. This is what we trained for.', 'NEW PR NEW PR NEW PR', k('golem', 8)),
    C('Ice bath', 'Recovery is part of the grind. Get up to Lake Effect country, find The Cold Shoulder. Bro they named it after a stretch.', 'couldnt feel my face. 10/10.', go('spire'), k('stalker', 10)),
    C('The Abandoned Gym', 'Its real bro. Off the Turnpike. Lord Skidmark never wiped the bench. NEVER. End him.', 'he wiped it bro. he finally wiped it.', go('keep'), k('morgrave', 1)) ] },
  granny: { from: 'Doris (road captain)', ch: [
    C('Get off my lawn', 'Dear. The nuggets are on the lawn again. I would do it but I have bingo.', 'Lawn looks lovely dear. Love, Doris. Sent by Doris.', k('mudling', 5)),
    C('Fix the Harley', 'Need copper for the exhaust. And boars keep chewing the saddlebags, the little devils.', 'She purrs. The bike, not me. Well.', get('o1', 6), k('boar', 5)),
    C('Rival gang', 'The Sock Bandits took my GOOD knitting. The angora. Ride out.', 'Found the angora. Found their teeth too. Kept both.', k('bandit', 7), box(1)),
    C('Sunday ride', 'Club ride to Windy Mill, then the woods. Wolves love a sidecar.', 'Mabel got a tattoo. It says Mabel.', go('mill'), k('wolf', 7)),
    C('Sunday roast', 'The girls are hungry. Trout, dear. And mind the zombies, they never call their mothers.', 'Not a crumb left. Mabel ate the napkin.', get('f2', 6), k('wight', 6)),
    C('Too spicy for Mabel', 'Hot Sauce Imps got in the chili. Mabel is fine. The bathroom is not.', 'We have repainted. Thank you dear.', k('imp', 10)),
    C('Dragon chicken', 'We are going to play chicken with that taco lizard. Do not swerve, dear.', 'IT SWERVED. Biggest win since Reno 1974.', k('drake', 1), em('cheer', 1)),
    C('One last ride', 'That Skidmark boy never sent a thank-you card. In MY day we took the Throne for less.', 'You are road captain now dear. Helmet is in the oven.', throne(30), k('morgrave', 1)) ] },
  lunchlady: { from: 'The Cafeteria', ch: [
    C('Mystery meat Monday', 'The mystery meat escaped. It is brown, it is round, it has EYES.', 'Back on the menu. Nobody asked questions.', k('mudling', 5)),
    C('Sloppy joe emergency', 'No meat, no fish, 300 kids. You know what to do.', 'Seconds were requested. A first.', k('boar', 5), get('f1', 6)),
    C('No cutting in line', 'Sock Bandits cut the line. In front of Tiny Tim. Serve them.', 'Line is straight. So straight.', k('bandit', 7), box(1)),
    C('Food safety', 'Inspector comes tomorrow. Cook ten clean meals and get the wolves out of the pantry.', 'We got a B. We framed it.', cook(10), k('wolf', 7)),
    C('Something in the salad', 'It is spiders. It is always spiders. There were never raisins.', 'Salad has been discontinued.', k('spider', 9)),
    C('Secret ingredient', 'I need lava fish and some hot sauce. Do not ask. Definitely do not tell Gary.', 'Gary quit. Gary came back. Gary cried.', get('f3', 6), k('imp', 8)),
    C('Taco Tuesday', 'That dragon has been selling OFF-BRAND tacos on MY Tuesday.', 'Tuesday is ours again.', k('drake', 1)),
    C('Detention', 'The Ice Queen of HR cut the pudding budget. Pudding. Go serve her a hot one.', 'Pudding for everyone. Pudding forever.', k('queen', 1), em('cheer', 1)) ] },
  wizard: { from: 'Mall Security (Doug)', ch: [
    C('Wand permit', 'Sir, you cannot do spells in the food court. But since you are here, there are nuggets in the fountain.', 'Fountain is clear. I saw nothing, sir.', k('mudling', 5)),
    C('Staff only', 'You said "staff only" means you need a staff. So get oak. And the boars are at the pretzel stand.', 'Pretzels are saved. Here is a coupon.', get('w1', 6), k('boar', 5)),
    C('Shoplifters', 'Sock Bandits cleaned out the sock kiosk. That was my cousin\u2019s kiosk.', 'He says you can have one sock. One.', k('bandit', 7), box(1)),
    C('The prophecy (a receipt)', 'You keep saying the stones have a message. Fine. Go read it and leave the wolves alone. Or not.', 'It said "no refunds". Chilling.', go('stones'), k('wolf', 7)),
    C('Potion of whatever this is', 'You need spiders for your smoothie. I do not want to know. I am just the group text.', 'It is glowing sir. Why did you give me one.', k('spider', 7), get('w2', 5)),
    C('Summon a parking spot', 'Mother Vent blew ash on level 3. Golems are parked in the handicap spots.', 'Best parking since 1998.', go('vent'), k('golem', 7)),
    C('Rival wizard', 'Guy up north says HE is the mall wizard. Different mall. Colder mall. Go show him.', 'There can be only one per mall.', k('revenant', 8), go('grave')),
    C('Closing time', 'Lord Skidmark is in the third floor bathroom and will not leave. You are our only hope, sir.', 'You are an honorary mall cop. Here is a segway. It is broken.', k('morgrave', 1), em('bow', 1)) ] },
};
const CORP = {
  bizman: { from: 'Greg from Corporate', ch: [
    C('Quick sync', 'Hey champ, circling back on the Spam Blobs clogging the Turnpike. Need five offboarded by EOD.', 'Love the hustle. Adding you to more meetings.', k('spam', 5)),
    C('Grow the pipeline', 'We need copper for the new sign, and our Raccoon Interns have started a second company. In our bins.', 'Numbers are up. Which numbers? Great question.', get('o1', 6), k('raccoon', 5)),
    C('Validate parking', 'Parking Cops towed the whole sales team. With the team inside. Fix it. Bring back an asset.', 'Expensed the tickets. And your bail. Kidding. Mostly.', k('cop', 7), box(1)),
    C('Offsite', 'Team building at The Cold Shoulder up in Lake Effect. The team is you. Hockey players for networking.', 'HR says a body check is not a handshake.', go('spire'), k('hockey', 7)),
    C('Vertical integration', 'Why BUY gear when you can forge it and also own the forge? Do not tell Linda.', 'Linda knows. Linda is furious.', make(3), get('o2', 6)),
    C('Liquidate the warehouse', 'Haunted forklifts and zombies on overtime. TIME AND A HALF, champ. Close the Rust Belt site.', 'We saved eleven dollars. Incredible quarter.', k('overtime', 9)),
    C('Acquire the forest', 'The Northwoods has trees we do not own yet. The lumberjacks lack shirts AND contracts.', 'They signed. In sap, but they signed.', k('lumber', 10)),
    C('Corner the corn', 'Ma Barley will not sell the farm. Occupy the Porcelain Throne to show we are serious, then make her an offer.', 'Farm to table. Our table. In the boardroom.', throne(30), k('mabarley', 1)) ] },
  bizwoman: { from: 'Priya, your assistant', ch: [
    C('Clear your 9 a.m.', 'Five Spam Blobs booked your morning without an agenda. I assume we decline. Physically.', 'Declined. Calendar is gorgeous.', k('spam', 5)),
    C('The coffee situation', 'The espresso machine needs a copper part. Also raccoons are running the front desk. Reviews are up, oddly.', 'Double shot on your desk. Raccoon-free.', get('o1', 6), k('raccoon', 5)),
    C('Contest the ticket', 'You were ticketed in your own parking spot. It has your name on it. I have a list of every Parking Cop.', 'All charges dropped. So were they.', k('cop', 7), box(1)),
    C('Site visit', 'The Lost Sock Memorial is listed as "lakefront, emotional". Take a look. Mind the hockey players.', 'Passed on the property. Kept one sock. Do not ask.', go('grave'), k('hockey', 7)),
    C('Cold call', 'The ice fishers have said no to our offer for nine years. In person, then. Bring mulletpine for the fire.', 'They said yes. Their teeth were chattering, but it counts.', k('icefish', 8), get('w2', 6)),
    C('He talked over you', 'Zamboni Zeke smoothed over your presentation. Literally drove over it. I have cleared your afternoon.', 'He has sent flowers. Frozen ones. Shattered on arrival.', k('zamboni', 1)),
    C('Expand west', 'The Northwoods is an untapped market. The moose there hold grudges and most of the land.', 'Forty new leases. The moose is on the board now.', k('moose', 9), go('barrow')),
    C('Eviction notice', 'Bigfoot has been landlord up there since forever and never fixed a sink. Serve him. I booked you two hours and a sword.', 'You own a forest. I moved your plants there. All of them.', k('bigfoot', 1), throne(20)) ] },
  emoguy: { from: 'Raven (bass player)', ch: [
    C('We sold out', 'ok so we signed to a label. they said the spam blobs in the lobby are "our first fans". make them feel something.', 'that riff you did mid-fight? the label owns it now.', k('spam', 5)),
    C('Merch strategy', 'marketing wants black shirts. we HAVE black shirts. get oak for hangers, and pigeons ate the logo.', 'its a pigeon eating our logo now. sold 900.', get('w1', 6), k('pigeon', 6)),
    C('Tour van', 'parking cops booted the van. my eyeliner is in there. it is melting. i look FINE.', 'we are smudged once more. in a loading zone.', k('cop', 7), box(1)),
    C('Album cover shoot', 'label says "somewhere cold but relatable". The Cold Shoulder. do not smile. then hockey players for the pit.', 'they airbrushed a smile on me. i have never been so angry. great for the lyrics.', go('spire'), k('hockey', 7)),
    C('Nobody understands us', 'the ice fishers sit alone in the dark all day in silence. honestly? goals. fight them for the spot.', 'one of them plays drums. he is better than ours.', k('icefish', 8)),
    C('Opening act', 'the label booked a ZAMBONI over us. it has a bigger following. handle it.', 'the slot is ours. the ice is awful now. on brand.', k('zamboni', 1)),
    C('Woods album', 'every band does a cabin album. there are spiders in the cabin. track one: spiders.', 'nine out of ten. they said it "had legs".', k('webber', 8), go('hush')),
    C('Buy the Midwest', 'plot twist we own the label now. Ma Barley says no concerts in her corn. play her the loud one.', 'corn festival. headliner: us. this is not a phase, its an acquisition.', k('mabarley', 1), em('bow', 1)) ] },
  emogirl: { from: 'xX_Lilith_Xx', ch: [
    C('Brand deal', 'the spam blobs got a sponsorship before me. ME. unfollow them. all the way.', 'ratio complete. the brand called.', k('spam', 5)),
    C('Main character commute', 'need moody city footage. copper for the jewelry, pigeons for the conflict.', '40k views. a pigeon is suing.', get('o1', 6), k('pigeon', 6)),
    C('Doxxed by parking', 'parking cops posted my plate AND my playlist. the playlist is what hurts.', 'my playlist is charting now. ugh. fine.', k('cop', 7), box(1)),
    C('Do not disturb', 'go find The Last Towel off the Turnpike. everyone says its sad. i need to know if its me sad.', 'its sadder than me. im furious.', go('gallows'), k('toll', 7)),
    C('Frozen era', 'the slush golems up at Lake Effect copied my whole look. gray, soggy, emotionally unavailable.', 'they melted. queen behaviour from me.', k('slush', 8)),
    C('Cancel the junkyard', 'the junkyard dogs are stanning Foreman Frank. start with the fans.', 'the fandom has collapsed. one of them lives with me now. his name is Gerard.', k('rustdog', 9), go('vent')),
    C('Cabincore', 'lumberjacks with no shirts keep walking into my forest content. collect evidence. and coldsilver.', 'the comments are UNWELL.', k('lumber', 9), get('o4', 5)),
    C('Block the landlord', 'Bigfoot wants to charge ME rent for standing in fog. no.', 'he blocked ME?? iconic loss. i own the fog now.', k('bigfoot', 1), em('dance', 1)) ] },
  gymbro: { from: 'Chad (spotter)', ch: [
    C('Franchise warm-up', 'BRO we are opening GYMS. Every town. First, five Spam Blobs. They are pure trans fat bro.', 'LIGHT WEIGHT BABY. LIGHT OVERHEAD TOO.', k('spam', 5)),
    C('Protein supply chain', 'Raccoons are in the protein powder bro. They are HUGE. Also a fish for omegas.', 'they left a tip. respect.', k('raccoon', 6), get('f1', 5)),
    C('Leg day parking', 'Parking Cops ticketed the squat rack. It was OUTSIDE bro. It was getting SUN.', 'rack is home. rack is safe.', k('cop', 7), box(1)),
    C('Meal prep Sunday', 'Cook ten meals. Same meal. Ten times. We are calling it a MENU bro. Then hockey guys for HIIT.', 'tastes like nothing. forty bucks a plate.', cook(10), k('hockey', 7)),
    C('Flagship location', 'Its real bro. The Abandoned Gym. Go find it. Its the dream. Then slush golems, for core.', 'I cried on the bench. I wiped it after. ALWAYS wipe it.', go('keep'), k('slush', 8)),
    C('Deadlift a forklift', 'Haunted Forklifts lift for a LIVING bro. You gotta out-lift the lift.', 'NEW PR NEW PR NEW PR', k('forklift', 8)),
    C('Natty or not', 'The moose up north are JACKED and will not say what they take. Find out. Ethically. With fists.', 'its berries bro. its just berries.', k('moose', 10)),
    C('Every barn a gym', 'Ma Barley throws hay bales one handed and says gyms are "for city folk". Last location bro. Win her over.', 'she coaches Tuesdays now. nobody skips Tuesdays.', k('mabarley', 1), throne(20)) ] },
  granny: { from: 'Doris (road captain)', ch: [
    C('Bingo hall LLC', 'We bought the bingo hall, dear. Five Spam Blobs keep calling out numbers that are not numbers.', 'Lovely. Mabel won. Mabel always wins. We own the machine.', k('spam', 5)),
    C('Fix the Harley', 'Need copper for the exhaust. And the raccoons are riding MY sidecar, dear. With goggles.', 'She purrs. We kept the goggles.', get('o1', 6), k('raccoon', 5)),
    C('Handicap spot', 'A Parking Cop asked if I was SURE I needed the good spot. Ride out.', 'Found his whistle. Found his other whistle. Kept both.', k('cop', 7), box(1)),
    C('Sunday ride', 'Club ride to the Lost Sock Memorial. I knitted half of those. Then hockey boys, they need manners.', 'One called me ma\u2019am. Lovely lad. Put him down gently.', go('grave'), k('hockey', 7)),
    C('Pension fund', 'The girls are hungry and the fund bought a lake. Trout, dear. Mind the ice fishers, they are Methodists.', 'Not a crumb left. The fund is up nine percent.', get('f2', 6), k('icefish', 7)),
    C('Junkyard negotiations', 'Those junkyard dogs have my old Harley, dear. The 1974. She has my good teeth in the saddlebag.', 'Smiling in the photo for once.', k('rustdog', 10)),
    C('Chicken with Frank', 'Foreman Frank says old ladies cannot own a factory. We will play chicken with him. Do not swerve.', 'HE SWERVED. The factory makes doilies now.', k('foreman', 1), em('cheer', 1)),
    C('Old rivals', 'Ma Barley beat me at the 1961 pie contest. With store-bought crust. I have bought the county to ask her about it.', 'She confessed. You are road captain now, dear. Helmet is in the oven.', throne(30), k('mabarley', 1)) ] },
  lunchlady: { from: 'The Cafeteria (now a chain)', ch: [
    C('Canned mystery meat', 'We are franchising. The canned mystery meat got out. It is pink, it is round, it has EYES.', 'Back in the can. The can is smiling.', k('spam', 5)),
    C('Rat pie, but pigeon', 'No meat, no fish, 300 stockbrokers. You know what to do.', 'They called it "squab" and paid double.', k('pigeon', 6), get('f1', 6)),
    C('No cutting in line', 'Parking Cops parked IN the drive-through. Serve them.', 'Line is straight. So straight.', k('cop', 7), box(1)),
    C('Food safety', 'City inspector tomorrow. Cook ten clean meals and get the hockey team off the salad bar.', 'We got a B. We trademarked it.', cook(10), k('hockey', 7)),
    C('Slushie machine', 'The slushie machine up north grew legs. Several machines. Blue raspberry is the angry one.', 'Brain freeze for everybody.', k('slush', 9)),
    C('Secret ingredient', 'I need lava fish for the secret sauce. The overtime crew ate the last batch. At their desks. Raw.', 'Gary signed an NDA. Gary cried on it.', get('f3', 6), k('overtime', 8)),
    C('Factory lunch', 'Foreman Frank gives his crew nine minutes for lunch. NINE. On my watch.', 'One full hour. With pudding.', k('foreman', 1)),
    C('Farm to tray', 'Bigfoot is sitting on the pudding forest and charging rent for it. Go serve him a hot one.', 'Pudding in every town from here to the ocean. Pudding forever.', k('bigfoot', 1), em('cheer', 1)) ] },
  wizard: { from: 'Mall Security (Doug)', ch: [
    C('The mall got bought', 'Sir, corporate bought the mall and you came with it. First task: there is spam in the fountain.', 'Fountain is clear. You have a badge now, sir. It says "Magic, Dept. of".', k('spam', 5)),
    C('Staff meeting', 'You came to the staff meeting to get a staff. So get oak. And raccoons are in the pretzel stand.', 'Pretzels are saved. The raccoons unionised.', get('w1', 6), k('raccoon', 5)),
    C('Wand validation', 'Parking says your carpet needs a permit to park. The flying one. I did not make the rule, sir.', 'Your carpet has its own level now. Level P7.', k('cop', 7), box(1)),
    C('The prophecy (a memo)', 'You keep saying the towel has a message. Fine. Go read it. Then deal with the toll robots.', 'It said "per my last email". Chilling.', go('gallows'), k('toll', 7)),
    C('Potion of whatever this is', 'You need mulletpine and an ice fisher\u2019s thermos. I do not want to know. I am just the group text.', 'It is glowing sir. Why did you give me one.', k('icefish', 7), get('w2', 5)),
    C('Summon a loading dock', 'Mother Vent blew ash on the new outlet mall. The forklifts have become... opinionated.', 'Best loading dock since 1998.', go('vent'), k('forklift', 7)),
    C('Rival wizard', 'Something in a cabin up north says IT is the forest wizard. It is several spiders in a robe.', 'There can be only one per region.', k('webber', 8), go('stones')),
    C('A mall in every field', 'Ma Barley will not let us build the Corn Mall. It would be made of corn, sir. You are our only hope.', 'You are a regional manager of magic. Here is a segway. It is broken.', k('mabarley', 1), em('bow', 1)) ] },
};
// Challenges that can only be done by playing your style well.
export const STYLE = {
  bruiser: { from: 'Coach Knuckles', t: [
    ['Ring the bell', 'Shield Bash them silly. I want to hear birds.', { k: 'stun', n: 8 }], ['Crowd control', 'Get three or more in one spin. Pull a group, then let it rip.', { k: 'multi', n: 4 }], ['Iron chin', 'Soak up hits and stay standing. That is the job.', { k: 'soak', n: 400, per: 1 }], ['No breaks', 'Win without going down. Death resets the count.', { k: 'streak', n: 10 }] ] },
  slinger: { from: 'Auntie Bullseye', t: [
    ['Stay out of reach', 'Land shots from 10 metres or more, sweetie. Close is for huggers.', { k: 'far', n: 20 }], ['Nailed it', 'Pin them to the floor. Then we chat.', { k: 'slow', n: 8 }], ['Make it rain', 'Three or more with one volley. Bunch them up first.', { k: 'multi', n: 4 }], ['Untouched', 'Beat them before they lay one finger on you.', { k: 'clean', n: 5 }] ] },
  hexer: { from: 'DJ Cauldron', t: [
    ['Drop the temperature', 'Freeze them mid-dance. Ice Lance, on the beat.', { k: 'root', n: 8 }], ['Bass drop', 'Meteor. Three or more. Feel it in your chest.', { k: 'multi', n: 4 }], ['Big numbers', 'Give me crits. The crowd loves a crit.', { k: 'crit', n: 15 }], ['Glass cannon', 'Finish them before they touch you.', { k: 'clean', n: 5 }] ] },
};
// The last chapter is where each side was headed all along.
for (const st of Object.values(FARM)) st.ch.push(C('Out of the Midwest', 'You are actually doing it. You are leaving. Get to City Hall, then find Todd and get yourself a place.', 'Look at you. City people. Do not forget us.', go('cityhall'), { k: 'home', n: 1 }));
for (const st of Object.values(CORP)) st.ch.push(C('Own the Midwest', 'One property left on the list: Windy Mill, all the way out past Boondock. Plant the flag. And get yourself a decent address in the city, you are the face of this now.', 'That is the whole map. Coast to corn. What do you want to buy next?', go('mill'), { k: 'home', n: 1 }));
export const STORY = { farm: FARM, corp: CORP };
export const storyOf = (s) => STORY[s.team][s.look];
const lvlXp = (l) => xpAt(l + 1) - xpAt(l);
export function storyTask(s) { const st = storyOf(s), c = st.ch[s.story.i]; if (!c) return null; const lvl = LV[s.story.i]; return { type: 'story', from: st.from, i: s.story.i, of: st.ch.length, lvl, title: c.title, msg: c.msg, done: c.done, goals: c.goals, have: s.story.have, gold: 40 + lvl * 35, xp: Math.round(lvlXp(lvl) * 1.5) }; }
export function styleTask(s, l) { const st = STYLE[s.cls], n = s.style.n, q = st.t[n % 4], tier = Math.floor(n / 4), g = { ...q[2] }; g.n = Math.round(g.n * (1 + tier * 0.4) * (g.per ? l : 1)); if (s.style.g) g.n = s.style.g; return { type: 'style', from: st.from, i: n, title: q[0] + (tier ? ' ' + (tier + 1) : ''), msg: q[1], done: 'That is what I am talking about. Next one is harder.', goals: [g], have: s.style.have, gold: 30 + l * 14, xp: Math.round(lvlXp(l) * 0.2) }; }
export const gigTask = (s) => (s.gig ? { type: 'gig', from: 'Gigs', ...s.gig } : null);
export const tasks = (s, l) => [storyTask(s), styleTask(s, l), gigTask(s)].filter(Boolean);
export const isDone = (t) => t.goals.every((g, i) => (t.have[i] || 0) >= g.n);
export const locked = (t, l) => t.type === 'story' && l < t.lvl;
const GIG = { kill: ['Pest control', 'Neighbors are complaining', 'Clean-up crew', 'Noise complaint'], gather: ['Same-day delivery', 'Curbside pickup', 'Bulk order'] };
export function makeGigs(s, l, rand) {
  const o = [], pick = (a) => a[Math.floor(rand() * a.length)], ms = Object.entries(MOBS).filter(([, d]) => !d.boss && d.side === s.team && d.lvl <= l + 4 && d.lvl >= l - 9);
  for (let i = 0; i < 2 && ms.length; i++) { const [w, d] = ms.splice(Math.floor(rand() * ms.length), 1)[0], n = 6 + Math.floor(rand() * 7); o.push({ title: pick(GIG.kill), goals: [k(w, n)], have: [0], gold: Math.round(n * (6 + d.lvl * 2.2)), xp: Math.round(mobXp(d) * n * 0.7) }); }
  const sk = NODE_KIND[pick(['tree', 'rock', 'pool'])], sl = skillLevelOf(s.skills[sk.skill]); let t = 1; for (let q = 1; q < 5; q++) if (sl >= TIER_SKILL[q] && l >= TIER_LEVEL[q] - 3) t = q + 1; const n = 8 + Math.floor(rand() * 8);
  o.push({ title: pick(GIG.gather), goals: [get(sk.mat + t, n)], have: [0], gold: n * (5 + t * 6), xp: Math.round(n * (8 + l * 5)) }); if (l >= 80) o.push({ title: 'Settle a rivalry', goals: [{ k: 'pk', n: 2 }], have: [0], gold: 2500, xp: 20000 }); return o;
}
const LM = { stones: 'The Leaning Stones', mill: 'Windy Mill', barrow: 'The Big Lump', hush: 'The Awkward Silence', vent: 'Mother Vent', spire: 'The Cold Shoulder', grave: 'Lost Sock Memorial', keep: 'the Abandoned Gym', cityhall: 'City Hall' };
export const LM_ZONE = { stones: 'gloam', cityhall: 'city', mill: 'meadow', barrow: 'gloam', hush: 'gloam', vent: 'cinder', spire: 'frost', grave: 'frost', keep: 'march' };
const plural = (n) => ({ 'Angry Goose': 'Angry Geese', 'Unwashed Wolf': 'Unwashed Wolves', 'Lumberjack, No Shirt': 'Shirtless Lumberjacks', 'Moose With a Grudge': 'Grudge Moose', 'Frosty Stray': 'Frosty Strays' })[n] || n + 's';
export function goalText(g) { switch (g.k) {
  case 'kill': return g.n === 1 ? `Beat ${MOBS[g.w].name}` : `Beat ${plural(MOBS[g.w].name)}`; case 'gather': return `Collect ${matName(g.w).toLowerCase()}`; case 'visit': return `Find ${LM[g.w]}`; case 'chest': return g.n > 1 ? 'Open chests' : 'Open a chest'; case 'emote': return `Do the ${g.w} emote`; case 'craft': return 'Forge gear with Big Linda'; case 'cook': return 'Cook meals with Chef Gary'; case 'throne': return 'Seconds holding the Porcelain Throne'; case 'pk': return 'Beat players in the arenas'; case 'home': return 'Get a home from Todd';
  case 'stun': return 'Stun enemies'; case 'slow': return 'Pin enemies'; case 'root': return 'Freeze enemies'; case 'multi': return 'Hit 3 or more at once'; case 'soak': return 'Damage taken'; case 'streak': return 'Wins in a row'; case 'far': return 'Hits from 10 m or more'; case 'clean': return 'Wins without being hit'; case 'crit': return 'Critical hits'; } }
export function goalWhere(g, team) { return g.k === 'kill' ? ZONES[MOBS[g.w].zone].name : g.k === 'gather' ? ZONES[tierZone(+g.w[1], team)].name : g.k === 'visit' ? ZONES[LM_ZONE[g.w]].name : g.k === 'pk' || g.k === 'throne' || g.k === 'home' ? ZONES.city.name : ''; }
