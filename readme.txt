=== HexGrinder - Hex Map Explorer ===
Contributors: yourname
Tags: rpg, hex map, tabletop, dungeons, exploration, game master
Requires at least: 5.0
Tested up to: 6.4
Requires PHP: 7.4
Stable tag: 2.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A tabletop RPG hex exploration tool with user accounts, cloud saves, and dungeon generation.

== Description ==

HexGrinder is a powerful hex map exploration generator for tabletop RPGs. It allows game masters and players to:

* **Explore procedurally generated hex maps** with multiple terrain types
* **Save maps to the cloud** with user accounts
* **Share maps** with other players (view or edit permissions)
* **Generate dungeons** when exploring certain hexes
* **Track travel logs** and take notes on each hex
* **Roll dice** with the built-in dice roller
* **Multiple biomes** including Standard and Frozen North
* **Multiple visual tilesets** for different aesthetics

= Features =

* **User Accounts**: Players can create accounts and save their maps
* **Cloud Saves**: Maps are automatically saved to your WordPress database
* **Map Sharing**: Share maps with other users for collaborative play
* **Public Maps**: Optionally make maps public for anyone to view
* **Auto-Save**: Maps automatically save every minute
* **Multiple Biomes**: Standard fantasy and Frozen North biomes
* **Dungeon Generation**: Procedural dungeon generation with encounters
* **Hex Notes**: Take notes on individual hexes
* **Party Notes**: Keep campaign-wide notes
* **Dice Roller**: Built-in dice roller for quick rolls
* **Mobile Friendly**: Works on tablets and mobile devices

= Shortcodes =

* `[hexgrinder_app]` - Display the main hex exploration application
* `[hexgrinder_dashboard]` - Display the user's saved maps dashboard
* `[hexgrinder_login_form]` - Display a custom login form

= Pages Created =

Upon activation, the plugin creates two pages:
* **Hex Explorer** - The main application
* **My Maps** - User dashboard for managing saved maps

== Installation ==

1. Upload the `hexgrinder` folder to the `/wp-content/plugins/` directory
2. Activate the plugin through the 'Plugins' menu in WordPress
3. Navigate to the auto-created "Hex Explorer" page to start using the app
4. (Optional) Configure settings in the HexGrinder admin menu

== Frequently Asked Questions ==

= Do users need to be logged in? =

No, users can play as guests, but maps won't be saved. Logged-in users can save maps to the cloud.

= Can I customize the terrain types? =

The terrain types are currently fixed, but you can modify the encounter tables in the `encounters/` folder.

= How do I add custom tilesets? =

Create a new folder in `tilesets/` with PNG images for each terrain type and a `tileset.json` configuration file.

== Changelog ==

= 2.0.0 =
* WordPress plugin version
* Added user accounts and authentication
* Added MySQL database storage
* Added map sharing functionality
* Added auto-save feature
* Added admin dashboard

= 1.0.0 =
* Initial standalone version

== Upgrade Notice ==

= 2.0.0 =
First WordPress plugin release with user accounts and cloud saves.

== Screenshots ==

1. Main hex exploration interface
2. User dashboard with saved maps
3. Dungeon exploration view
4. Map sharing dialog

== Database Tables ==

The plugin creates the following database tables:

* `{prefix}_hexgrinder_maps` - Stores map data
* `{prefix}_hexgrinder_party_notes` - Stores party notes
* `{prefix}_hexgrinder_map_shares` - Stores map sharing permissions
* `{prefix}_hexgrinder_user_settings` - Stores user preferences
