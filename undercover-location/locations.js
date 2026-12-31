"use strict";

// Each line contains a location followed by its roles.
const UNDERCOVER_LOCATIONS = `
Rooftop garden|Head gardener|Beekeeper|Compost volunteer|Building caretaker|Landscape designer|Herb grower|Irrigation technician|Seed donor|Neighbour visiting the garden
Community radio station|Breakfast presenter|Sound engineer|Newsreader|Producer|Studio guest|Traffic reporter|Music librarian|Volunteer receptionist|Broadcast technician
Indoor climbing gym|Route setter|Belay instructor|Duty manager|Climber on a first visit|Competition judge|Gear shop assistant|Safety inspector|Youth coach|Wall maintenance technician
Ceramics studio|Pottery teacher|Kiln operator|Glaze technician|Wheel student|Sculptor|Clay supplier|Studio receptionist|Visiting artist|Shelf organiser
Night market|Dumpling vendor|Jewellery maker|Market manager|Street musician|Early shopper|Ticket checker|Food inspector|Lantern installer|Cleanup volunteer
Wildlife rehabilitation centre|Animal veterinarian|Bird handler|Rescue driver|Volunteer feeder|Release coordinator|Enclosure repairer|Record keeper|School visitor|Animal diet specialist
Mountain weather station|Forecast officer|Instrument technician|Radio operator|Snow observer|Mountain guide|Equipment courier|Site caretaker|Cloud researcher|Visiting photographer
Mobile library van|Van driver|Librarian|Library card applicant|Reading club host|Book donor|Library assistant|Route planner|Repair technician|District coordinator
Aquarium after closing|Night aquarist|Tank diver|Water chemist|Jellyfish keeper|Security guard|Maintenance plumber|Cleaning supervisor|Vet on call|Photographer with permission
Weekend bicycle workshop|Lead mechanic|Apprentice|Wheel builder|Parts donor|Workshop host|Commuter with a puncture|Tool organiser|Bike safety trainer|Frame painter
Outdoor film screening|Projectionist|Screen installer|Snack vendor|Sound technician|Volunteer usher|Film programmer|Park caretaker|Audience member|Accessibility coordinator
River ferry terminal|Ferry captain|Deckhand|Ticket clerk|Dock supervisor|Commuter|Maintenance electrician|Freight handler|Safety officer|Visitor with a bicycle
Botanical seed bank|Seed collector|Germination researcher|Freezer technician|Cataloguer|Botanist|Conservation officer|Lab assistant|Sample courier|Visiting student
Old observatory|Telescope operator|Astronomy guide|Restoration engineer|Night watchperson|School teacher|Astronomy student|Dome technician|Meteor observer|Ticket desk volunteer
Street food test kitchen|Recipe developer|Taste tester|Prep cook|Ingredient buyer|Food photographer|Dishwasher|Kitchen supervisor|Supplier representative|Food safety adviser
Record pressing plant|Mastering engineer|Press operator|Quality inspector|Label designer|Packaging clerk|Vinyl mixer|Machine technician|Warehouse picker|Musician collecting an order
Mountain cable car station|Cabin attendant|Station controller|Line engineer|Ticket seller|Queue marshal|Weather monitor|Rescue technician|Tour guide|Passenger with luggage
Community repair cafe|Sewing volunteer|Appliance repairer|Greeter|Tool lender|Bike repair volunteer|Visitor with a broken lamp|Tea server|Parts sorter|Safety lead
Harbour fish auction|Auctioneer|Fishing skipper|Market porter|Restaurant buyer|Ice supplier|Weighing clerk|Quality grader|Floor cleaner|Harbour inspector
Public clock tower|Clockmaker|Bell ringer|Heritage guide|Structural engineer|Tower custodian|Visitor|Conservation architect|Maintenance apprentice|Sound surveyor
Caving equipment depot|Helmet fitter|Trip leader|Rope inspector|Rescue volunteer|Sign-out clerk|Equipment renter|Map keeper|Lamp technician|Training organiser
Festival costume tent|Costume maker|Fitting assistant|Dancer|Event dresser|Fabric supplier|Laundry runner|Makeup artist|Wardrobe lead|Runner collecting an outfit
Model railway exhibition|Switch controller|Scenery painter|Layout builder|Club chair|Ticket volunteer|Model seller|Train spotter|Electrical repairer|Visitor pointing out a derailment
Urban bat survey|Bat researcher|Ultrasonic detector operator|Volunteer recorder|Park ranger|Route guide|Camera assistant|Bat rescue adviser|Council ecologist|Student observer
Lakeside wool mill|Loom operator|Yarn dyer|Wool grader|Machine fitter|Stock clerk|Textile designer|Mill guide|Spinner|Packing assistant
Cider orchard|Orchard manager|Apple picker|Press operator|Fermentation technician|Delivery driver|Fruit grader|Beekeeper|Tasting host|Irrigation worker
Beach clean-up|Volunteer coordinator|Litter surveyor|Glove distributor|Recycling collector|Lifeguard|Beach ranger|Permit officer|Volunteer photographer|Volunteer picking up bottle caps
Train restoration shed|Steam fitter|Coach carpenter|Locomotive painter|Tool keeper|Restoration planner|Museum guide|Volunteer driver|Brake inspector|Electrical apprentice
Food pantry packing room|Donation sorter|Bag packer|Delivery coordinator|Stock checker|Dietary adviser|Driver|Volunteer cook|Hygiene supervisor|New volunteer
Rainwater pumping station|Pump engineer|Water sampler|Control operator|Electrician|Site security officer|Pipe fitter|Flood inspector|Maintenance scheduler|Apprentice technician
Kite-making tent|Kite designer|Sail cutter|Spar builder|Tail maker|Wind reporter|Field marshal|Parent helper|Workshop tutor|Contest entrant
Canal lock|Lock keeper|Barge skipper|Towpath ranger|Canal engineer|Cyclist at the gate|Waterway inspector|Deck crew member|Gong operator|Water level observer
Coastal lifeboat station|Rescue coxswain|Shore crew member|Radio dispatcher|Engine mechanic|Launch operator|Training officer|First aid volunteer|Station secretary|Fundraising visitor
Bookbinding workshop|Bookbinder|Paper marbler|Cover designer|Gilding artist|Print collector|Apprentice|Restoration specialist|Order clerk|Cutting machine operator
Underground mushroom farm|Cultivation lead|Harvest worker|Ventilation technician|Spawn supplier|Substrate mixer|Quality checker|Packing supervisor|Delivery collector|Farm tour guide
Sand sculpture contest|Sand sculptor|Contest judge|Water bucket runner|Barrier installer|Event organiser|Beach ranger|Carving tool vendor|Photographer|Spectator voting for a favourite
Lakeside rowing club|Coxswain|Stroke rower|Boat repairer|Novice coach|Safety launch driver|Boathouse caretaker|Race steward|Timekeeper|New club member
Historical map archive|Map conservator|Archivist|Cataloguing assistant|Cartography historian|Scanning technician|Reading room attendant|Family history researcher|Archive courier|Climate control engineer
Tea blending room|Tea blender|Leaf grader|Tasting assistant|Blend developer|Packaging operator|Scale technician|Ingredient buyer|Production supervisor|Visitor on a tour
Winter ice sculpture workshop|Ice carver|Block supplier|Freezer operator|Chainsaw technician|Lighting designer|Ice mould maker|Workshop assistant|Event planner|Safety marshal
`.trim().split("\n").map(line => {
  const [name, ...roles] = line.trim().split("|");
  return { name, roles };
});
