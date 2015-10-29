/**
 * Created by jhoffsis on 7/13/15.
 */

define(['backbone',
        'marionette',
        'app/vent',
        'app/app',
        'interactions/pageturner/model',
        'interactions/pageturner/mainview',
        'interactions/pageturner/clickreveal/formats',
        'interactions/pageturner/clickreveal/freshman',
        'interactions/pageturner/clickreveal/sophomore',
        'text!templates/interactions/pageturner/clickreveal/formats.html',
        'text!templates/interactions/pageturner/clickreveal/freshman.html',
        'text!templates/interactions/pageturner/clickreveal/sophomore.html'
    ],
    function(Backbone, Marionette, vent, app, Model, MainView, CRFormats, CRFreshman, CRSophomore, templateFormats, templateFreshman, templateSophomore){

    var Module = Marionette.Object.extend({


        initialize: function (options) {
            this.url = options.url;
            this.menuModel = options.menuModel;
        },

        start: function() {
            trace('pageturner onStart', 1);

            // create model, passing in url and menu data
            // model calls fetch(), then fires init-complete when data is loaded
            this.model = new Model({url:this.url, menuModel:this.menuModel});
            this.listenTo(this.model, 'model:init-complete', this.onModelLoaded);
        },

        onModelLoaded: function () {
            trace('pageturner: onModelLoaded()');
            this.initView();
            vent.trigger('module:ready', this.model.get('assetManifest'));
        },

        initView: function () {
            this.view = new MainView({
                model:this.model,
                interactions: {
                    cr_formats: {
                        module: CRFormats,
                        template: templateFormats
                    },
                    cr_freshman: {
                        module: CRFreshman,
                        template: templateFreshman
                    },
                    cr_sophomore: {
                        module: CRSophomore,
                        template: templateSophomore
                    }
                }
            });
            this.listenTo(this.view, 'mainview:activity-complete', this.onActivityComplete);
        },

        onActivityComplete: function () {
            vent.trigger('module:complete', this.menuModel);
            vent.trigger('module:done');
        },

        onDestroy: function () {
            this.model.destroy();
            this.view.destroy();
        }

    });

    return Module;


});