/**
 * Created by jhoffsis on 7/13/15.
 */

define([
    "marionette",
    "app/vent",
    "ui/popup",
    "text!templates/interactions/click_reveal/mainview.html",
    "text!templates/ui/popup_info.html", "text!templates/splashscreens/splash.html", "text!templates/splashscreens/conclusion.html"],
    function (Marionette, vent, Popup, text, popuptext, splashtext, conclusiontext) {
    return Marionette.ItemView.extend({

        template : text,

        ui: {
            //
            feedbackContainer: '.feedback-container',
            splashContainer: '.splash-container',
            conclusionContainer: '.conclusion-container',
            scrim: '.scrim-background',
            continueButton: '.continue-button',
            items: '.cr-item'
        },

        events : {
            'click @ui.continueButton': 'onButtonClicked',
            'click @ui.items': 'onItemClicked'
        },

        initialize: function (options) {
            trace('mainview: initialize()');

            this.model = options.model;
            this.soundPlayer = options.soundPlayer;

        },

        onRender: function() {
            var textObj = {
                'template': popuptext,
                'showTitle': true,
                'title': '',
                'body': '',
                'containerClass': 'dyndisplay-popup'
            }
            this.textbox = new Popup(textObj);

            this.ui.feedbackContainer.append(this.textbox.render().el);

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

            this.$win = $(document);

            this.buttonEnable(this.ui.continueButton, false);

            //TweenMax.set(this.$popupView, {autoAlpha: 0.0, top: '100%'});
            TweenMax.set(this.ui.scrim, {autoAlpha: 0.0, top: '100%'});

            this.splash.$el.show();
            this.$el.hide();
            this.$el.fadeIn();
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

        showConclusion: function () {
            this.conclusion.$el.fadeIn();
            this.trigger('mainview:show-conclusion');
        },

        endInteraction: function () {
            this.trigger('mainview:activity-complete');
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

        onItemClicked: function (e) {
            var $button = $(e.currentTarget),
                dataID = $button.attr('data-id'),
                item = this.model.items.get(dataID),
                audioID = item.get('audioID'),
                textObj = {
                    header: item.get('header'),
                    body: item.get('body')
                };

            this.model.updateChoice(dataID);

            this.ui.items.removeClass('selected');
            $button.addClass('selected completed');


            this.$selectedButton = $button;

            vent.trigger('play_sfx', 'answer_click');


            this.showText(textObj, 0.5);
            if (this.model.allComplete()) {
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

        startAnimation: function () {
            if(this.tl_anim) {
                this.tl_anim.play(0);
            }
        },

        stopAnimation: function () {
            if(this.tl_anim) {
                this.tl_anim.stop(0);
            }
        },

        onAnimComplete: function () {

        },

        constructInteraction: function () {
            /*this.tl_anim = new TimelineMax({
                paused: true,
                onComplete: this.onAnimComplete,
                onCompleteScope: this
            });*/

        },

        onDestroy: function () {

        }
    });

});