const DB_NAME = 'tascadb';
const DB_VERSION = 8;
let DB;

// IndexedDB can only store plain data; values from components are Vue 3 reactive
// Proxies ("could not be cloned"). Everything stored here is JSON data.
const plain = (value) => JSON.parse(JSON.stringify(value));

export default {

	async getDb() {
	return new Promise((resolve, reject) => {

		if(DB) { return resolve(DB); }
            let request = window.indexedDB.open(DB_NAME, DB_VERSION);

			request.onerror = () => {
				reject('Error');
			};
	
			request.onsuccess = e => {
				DB = e.target.result;
				resolve(DB);
			};
			
			request.onupgradeneeded = e => {
				let db = e.target.result;
				const stores = Array.from(db.objectStoreNames);
				if (e.oldVersion > 1 && stores.includes("user")) {
					db.deleteObjectStore("user");
				}
				if (e.oldVersion > 5 && stores.includes("filters")) {
					db.deleteObjectStore("filters");
				}
				if (!stores.includes("user") || e.oldVersion > 1) {
					db.createObjectStore("user");
				}
				if (!stores.includes("filters") || e.oldVersion > 5) {
					db.createObjectStore("filters");
				}
				if (!stores.includes("calls")) {
					db.createObjectStore("calls", { keyPath: "id", autoIncrement: true });
				}
			};
		});
	},
	async deleteUser() {

		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['user'],'readwrite');
			trans.oncomplete = () => {
				resolve();
			};

			let store = trans.objectStore('user');
			store.delete('user');
		});	
	},

	async saveUser(user) {

		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['user'],'readwrite');
			trans.oncomplete = () => {
				resolve();
			};

			let store = trans.objectStore('user');
			store.put(plain(user),'user');

		});
	
	},
    
    async saveSettings(settings) {

		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['user'],'readwrite');
			trans.oncomplete = () => {
				resolve();
			};

			let store = trans.objectStore('user');
			store.put(plain(settings),'settings');

		});
	
	},
    async getSettings() {

		let db = await this.getDb();

        return new Promise(resolve => {
			let trans = db.transaction(['user'],'readonly');
            trans.oncomplete = () => {
				resolve(settings);
			};
            let settings = {}
			let store = trans.objectStore('user');
            let request = store.get('settings')
            request.onsuccess = e => {
                settings = e.target.result;
            }
            
        });    
            
	},
	async deleteSettings() {

		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['user'],'readwrite');
			trans.oncomplete = () => {
				resolve();
			};

			let store = trans.objectStore('user');
			store.delete('settings');
		});	
	},
    async getUser() {

		let db = await this.getDb();

        return new Promise(resolve => {
			let trans = db.transaction(['user'],'readonly');
            trans.oncomplete = () => {
				resolve(user);
			};
            let user = {}
			let store = trans.objectStore('user');
            let request = store.get('user');
            request.onsuccess = e => {
                user = e.target.result;
            }
            
        });    
            
	},
	
	
	async saveFilters(filters,name) {

		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['filters'],'readwrite');
			trans.oncomplete = () => {
				resolve();
			};

			let store = trans.objectStore('filters');
			store.put(plain(filters),name);

		});
	
	},
	
	async getFilters(name) {

		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['filters'],'readonly');
			trans.oncomplete = () => {
				resolve(filters);
			};
			let filters = {};
			let store = trans.objectStore('filters');
			let request = store.get(name);
            request.onsuccess = e => {
                filters = e.target.result;
            }
		});
	
	},
	async deleteFilters() {

		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['filters'],'readwrite');
			trans.oncomplete = () => {
				resolve();
			};

			let store = trans.objectStore('filters');
			store.openKeyCursor().onsuccess = (event) => {
				let cursor = event.target.result;
				if (cursor) {
					store.delete(cursor.key);
				}
			};
		});	
	},
	async saveCall(call) {
		let db = await this.getDb();
		return new Promise(resolve => {

			let trans = db.transaction(['calls'],'readwrite');
			trans.oncomplete = () => {
				resolve(id);
			};

			let id = null
			let store = trans.objectStore('calls');
			let request = store.add(plain(call));
			request.onsuccess = e => {
				id = e.target.result;
            }

		});
	
	},
	async updateCall(call) {
		let db = await this.getDb();
		return new Promise(resolve => {

			let trans = db.transaction(['calls'],'readwrite');
			trans.oncomplete = () => {
				resolve();
			};

			let store = trans.objectStore('calls');
			store.put(plain(call));
		});
	
	},
	async getCalls() {
		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['calls'],'readonly');
			trans.oncomplete = () => {
				resolve(calls);
			};
			let calls = [];
			let store = trans.objectStore('calls');
			let request = store.getAll();
            request.onsuccess = e => {
                calls = e.target.result;
            }
		});	
	},
	async deleteCall(id) {

		let db = await this.getDb();

		return new Promise(resolve => {

			let trans = db.transaction(['calls'],'readwrite');
			trans.oncomplete = () => {
				resolve();
			};

			let store = trans.objectStore('calls');
			store.delete(id);
		});	
	},
}
