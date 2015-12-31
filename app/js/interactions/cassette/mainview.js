/**
 * Created by jhoffsis on 7/13/15.
 */

define(["marionette", "app/vent", "ui/popup", "text!templates/interactions/cassette/mainview.html", "text!templates/ui/popup_info.html", "text!templates/splashscreens/splash.html", "text!templates/splashscreens/conclusion.html"], function (Marionette, vent, Popup, text, popuptext, splashtext, conclusiontext) {
    return Marionette.ItemView.extend({

        template : text,

        ui: {
            //
            textboxContainer: '.info-container',
            splashContainer: '.splash-container',
            conclusionContainer: '.conclusion-container',
            continueButton: '.continue-button',
            draggables: '.cassette-case',
            checkmarks: '.cassette-checkmark-container',
            door: '.cassette-door',
            cassettePlaying: '.cassette-playing',
            ejectButton: '.cassette-eject-button'
        },

        events : {
            'click @ui.continueButton': 'onButtonClicked',
            'click @ui.ejectButton': 'doEject'
        },

        initialize: function (options) {
            trace('mainview: initialize()');

            this.model = options.model;
            this.listenTo(this.model, 'model:update', this.onModelUpdate);

        },

        onRender: function() {
            var textObj = {
                'template': popuptext,
                'showTitle': true,
                'title': '',
                'body': '',
                'buttons': [],
                'containerClass': 'splatter-popup'
            }
            this.textbox = new Popup(textObj);

            this.ui.textboxContainer.append(this.textbox.render().el);

            var splashModel = {
                    backgroundColor: this.model.get('backgroundColor'),
                    colors: this.model.get('colors'),
                    name: this.model.get('name'),
                    modulename: this.model.get('menuModel').get('moduleName').toLowerCase()
                },
                body = this.model.get('text').splash.body,
                multiScreen = $.isArray(body) && body.length > 1,
                splashObj = {
                    'template': splashtext,
                    'title': this.model.get('text').splash.header,
                    'body': this.model.get('text').splash.body,
                    'model': new Backbone.Model(splashModel),
                    'buttons': [
                        {'id': 'continue', 'label': multiScreen ? 'Next' : 'Continue'}
                    ],
                    'containerClass': 'splash-popup'
                }
            this.splash = new Popup(splashObj);
            this.ui.splashContainer.append(this.splash.render().el);
            this.listenTo(this.splash, 'continue:clicked', multiScreen ? this.nextSplashScreen : this.startInteraction);
            this.listenTo(this.splash, 'popup:last-screen', this.lastSplashScreen);

            var conclModel = this.model.get('text').conclusion,
                conclObj;

            conclModel.colors = this.model.get('colors');
            conclModel.badge = this.model.get('menuModel').get('badge');
            conclModel.name = this.model.get('name');
            conclModel.modulename = this.model.get('menuModel').get('moduleName').toLowerCase();
            conclObj = {
                'template': conclusiontext,
                'model': new Backbone.Model(conclModel),
                'buttons': [
                    {'id': 'continue', 'label': 'Continue'}
                ],
                'containerClass': 'splash-popup'
            }
            this.conclusion = new Popup(conclObj);
            this.ui.conclusionContainer.append(this.conclusion.render().el);
            this.listenToOnce(this.conclusion, 'continue:clicked', this.endInteraction);


            this.constructInteraction();

            this.buttonEnable(this.ui.continueButton, false);

            this.splash.$el.show();
        },

        nextSplashScreen: function () {
            this.splash.nextScreen();
        },

        lastSplashScreen: function () {
            var $textbox = this.splash.$el.find('.splash-text-container'),
                $button = this.splash.$el.find('.popup-button');

            $button.html('Continue');

            this.stopListening(this.splash, 'continue:clicked', this.nextSplashScreen);
            this.listenToOnce(this.splash, 'continue:clicked', this.startInteraction);
        },

        startInteraction: function () {
            this.splash.$el.fadeOut();
            this.textbox.$el.show();
            this.hideText();
            this.trigger('mainview:activity-start');
        },

        onButtonClicked: function (e) {
            var $button = $(e.currentTarget),
                id = $button.attr('id'),
                dataID = $button.attr('data-id');

            vent.trigger('play_sfx', 'button_click');

            this.showConclusion();
        },

        buttonEnable: function ($button, enable) {
            if(enable) {
                $button.addClass('enabled button-reveal').removeClass('disabled');
                setTimeout(function () {
                    $button.removeClass('button-reveal');
                }.bind(this), 1600)
            } else {
                $button.removeClass('enabled').addClass('disabled');
            }
        },

        onModelUpdate: function (complete) {
            if (complete) {
                //this.ui.continueButton.addClass('enabled').removeClass('disabled');
                this.buttonEnable(this.ui.continueButton, true);
            }
        },

        showText: function (textObj) {
            var $content = this.textbox.$el.find('.content');
            $content.fadeOut(function () {
                this.textbox.setText(textObj);
                $content.fadeIn();
            }.bind(this));
        },

        hideText: function () {
            var $content = this.textbox.$el.find('.content');

            $content.fadeOut()
        },

        showConclusion: function () {
            this.conclusion.$el.fadeIn();
            this.trigger('mainview:show-conclusion');
        },

        doDrop: function ($drag) {
            var dragID = $drag.attr('data-id'),
                element = this.model.elements.get(dragID),
                body = element.get('body').slice(0),
                textObj;

            body.unshift('<h2>' + element.get('subheader') + '</h2>');
            textObj = {header: element.get('header'), body: body.join('')};
            this.model.setID(dragID);
            this.ui.cassettePlaying.removeClass().addClass('cassette-playing ' + dragID);
            this.ui.door.removeClass('open');

            setTimeout(function () {$drag.css('opacity', 0.4);}, 10);
            var $checkmark = this.ui.checkmarks.find('[data-id="' + dragID + '"]');

            $checkmark .css('opacity', 1.0);

            if (this.oldDrag != null) {
                this.oldDrag.css('opacity', 1.0);
            }

            this.oldDrag = $drag;
            this.showText(textObj);

            vent.trigger('play_sfx', 'drag_drop');

        },

        doEject: function () {
            if (this.oldDrag != null) {
                this.oldDrag.css('opacity', 1.0);
                this.oldDrag = null;
            }

            this.hideText();

            this.ui.cassettePlaying.removeClass().addClass('cassette-playing');
            this.ui.door.addClass('open');

            vent.trigger('play_sfx', 'eject');
        },

        constructInteraction: function () {
            var self = this;

            this.ui.draggables.draggable({
                revert: 'invalid',
                revertDuration: 0.3,
                helper: function (event, ui) {
                    var id = $(this).attr('data-id'),
                        selector = '<div class="cassette-drag-helper ' + id + '"></div>';

                    return $(selector)

                },
                cursorAt: {top:95, left: 145},
                snap: true,
                zIndex: 100,
                start: function (event, ui) {$(this).css('opacity', 0.4);},
                stop: function (event, ui) {$(this).css('opacity', 1.0);}
            });


            this.ui.door.droppable({
                drop: function (e, ui) {
                    var $drag = ui.draggable

                    self.doDrop($drag);

                },
                tolerance: 'intersect',
                hoverClass: 'open',
                accept: '.cassette-case'
            });
        },

        endInteraction: function () {
            this.trigger('mainview:activity-complete');
        },

        onDestroy: function () {
        }
    });

});