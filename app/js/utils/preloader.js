/**
 * Created with JetBrains WebStorm.
 * User: johnhoffsis
 * Date: 2/6/15
 * Time: 4:36 PM
 * To change this template use File | Settings | File Templates.
 */
define(['marionette', 'app/vent'], function (Marionette, vent) {


    var Preloader = Marionette.Object.extend({
        loader: null,
        callback: null,
        scope: null,
        loadCompleted: false,
        loadedItems: {},
        nLoaded: 0,
        loadThrottle: 0,

        initialize: function () {
            trace('initPreloader')
            this.loader = new createjs.LoadQueue(true);
            this.loader.installPlugin(createjs.Sound);
            this.loader.setMaxConnections(8);

            //For some reason, listenTo isn't working with Backbone 1.2.0 and higher

            /*this.listenTo(this.loader, 'fileload', this.onFileLoad);
            this.listenTo(this.loader, 'complete', this.onComplete);
            this.listenTo(this.loader, 'error', this.onError);
            this.listenTo(this.loader, 'fileerror', this.onFileError);
            this.listenTo(this.loader, 'progress', this.onProgress);*/

            this.loader.on('fileload', this.onFileLoad, this)
            this.loader.on('progress', this.onProgress, this)
            this.loader.on('complete', this.onComplete, this)
            this.loader.on('error', this.onError, this)
            this.loader.on('fileerror', this.onFileError, this)
        },

        preload: function (manifest, callback, scope) {
            trace('preloader: preload')

            this.callback = callback;
            this.scope = scope;

            this.loadCompleted = false;
            this.nLoaded = 0;

            var culledManifest = [],
                item, i;

            for(i = 0; i<manifest.length; i++) {
                item = manifest[i];
                if(!this.loadedItems[item.src]){
                    culledManifest.push(item);
                }
            }

            trace('Manifest Length: '+culledManifest.length)

            if(culledManifest.length) {

                this.loader.loadManifest(culledManifest);
            }else {
                this.onComplete(null);
            }

        },

        onProgress: function(e) {
            this.trigger('progress', this.loader.progress);
            if(this.loader.progress > 1 && !this.loadCompleted ) {
                setTimeout(function () {

                    this.onComplete(null);

                }.bind(this), 2000)
            }
        },

        onFileLoad: function (e) {
            if (e.item.type == 'image') {
                trace('Preloader: image loaded: '+e.item.id);
            }
            if (e.item.type == 'sound') {
                //trace('Preloader: sound loaded: '+e.item.id);
            }
            if (e.item.type == 'manifest') {
                //trace('Preloader: sound loaded: '+e.item.id);
            }

            this.loadedItems[e.item.src] = true;
            this.nLoaded ++;
            trace('nLoaded --> ' + this.nLoaded)
           // trace('preloader.progress --> ' + this.loader.progress)


        },

        onComplete: function (e) {
            if(e==null){
                if(!this.loadCompleted){
                    trace('Error: onComplete called from onPRogress [fired event: ' + !this.loadCompleted + ']')
                }
            }
            if(!this.loadCompleted) {
                setTimeout(function() {
                    this.loadCompleted = true;
                    trace('Preloader: onComplete()');
                    vent.trigger('preloader:load-complete');
                    if(this.callback != null) {
                        this.callback.call(this.scope);
                    }
                }.bind(this), this.loadThrottle);


            }

        },

        onError: function (e) {
            trace('LOADING ERROR:');
            trace(e);
            trace('     id: '+e.data.id);
            trace('     src: '+e.data.src);
            alert('id: '+ e.data.id+'\nsrc:'+ e.data.src)
        },

        onFileError: function (e) {
            trace('FILE ERROR:');
            trace(e);

            //alert('id: '+ e.data.id+'\nsrc:'+ e.data.src)
        }
    });
    //_.extend(Preloader, Backbone.Events);

    return new Preloader();
})