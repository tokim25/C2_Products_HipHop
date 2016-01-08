/**
 * Created by jhoffsis on 7/13/15.
 */

define(["marionette", "app/vent", "ui/popup", "text!templates/interactions/video/mainview.html", "text!templates/ui/popup_feedback.html", "text!templates/splashscreens/splash.html", "text!templates/splashscreens/conclusion.html"], function (Marionette, vent, Popup, text, popuptext, splashtext, conclusiontext) {
    return Marionette.ItemView.extend({

        template : text,

        ui: {
            splashContainer: '.splash-container',
            conclusionContainer: '.conclusion-container',
            feedbackContainer: '.feedback-container',
            video: 'video',
            sketchBox: '.sketch-box-line-lg',
            continueButton: '.continue-button',
            scrim: '.scrim-background'
        },

        events : {
            'click @ui.continueButton.enabled': 'onButtonClicked',
            'click @ui.popupButton': 'showPopup'
        },


        initialize: function (options) {
            trace('mainview: initialize()');
            this.model = options.model;

            this.listenTo(vent, 'window:lose-focus', this.loseFocus);
            this.listenTo(vent, 'window:resume-clicked', this.getFocus);

            this.videoPlaying = false;
            this.resumeVideo = false;
        },

        onRender: function() {
            trace('mainview: onRender()');

            var feedbackObj = {
                'template': popuptext,
                'showTitle': true,
                'title': 'The new and IMPROVED title!',
                'body': '<p>The new and improved popup title, fo sho! O, wait, this is complete crap!</p>',
                'buttons': [{'id': 'ok', 'label': 'OK'}],
                'containerClass': 'tamborine-popup'
            }
            this.feedback = new Popup(feedbackObj);
            this.listenTo(this.feedback, 'ok:clicked', this.onFeedbackDismissed);
            this.ui.feedbackContainer.append(this.feedback.render().el);

            this.$feedback = this.feedback.$el.find('.tamborine-popup');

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

            if (conclModel != undefined) {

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
                this.listenTo(this.conclusion, 'continue:clicked', this.endInteraction);
            }

            this.splash.$el.show();

            this.$win = $(window);
            this.constructInteraction();
            //this.startInteraction();
            this.ui.scrim.hide();
            this.ui.continueButton.removeClass('enabled').addClass('disabled');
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
            this.splash.$el.hide();
            this.ui.video.show();
            this.ui.video[0].play();
            this.videoPlaying = true;
            this.trigger('mainview:activity-start');
        },

        showFeedback: function () {
            this.feedback.$el.fadeIn();
            this.ui.scrim.fadeIn();
        },

        hideFeedback: function () {
            this.feedback.$el.fadeOut();
            this.ui.scrim.fadeOut();
        },

        onVideoComplete: function () {
            this.ui.continueButton.addClass('enabled').removeClass('disabled');
            this.videoPlaying = false;
        },

        onButtonClicked: function (e) {
            var $button = $(e.currentTarget), id = $button.attr('id'), dataID = $button.attr('data-id');

            switch (dataID) {
                case 'submit':
                    break;
                case 'continue':
                    this.showConclusion();
            }

            vent.trigger('play_sfx', 'button_click');
        },

        constructInteraction: function () {
            this.ui.video.bind("ended", function() {
                this.onVideoComplete();
            }.bind(this));

            this.ui.video.bind("pause", function() {
                this.videoPlaying = false;
                trace("video PAUSE", 4);
            }.bind(this));

            this.ui.video.bind("play", function() {
                this.videoPlaying = true;
                trace("video PLAY", 4);
            }.bind(this));

            this.ui.video.hide();
            var videoFile = this.model.get('videoPath'),
                //markup = "<source src='"+videoFile+".mp4' type='video/mp4'><source src='"+videoFile+".webm' type='video/webm'>";
                markup = "<source src='"+videoFile+".mp4' type='video/mp4'>";
            this.ui.video.html(markup);
            this.ui.video[0].load();
        },

        loseFocus: function () {
              if(this.videoPlaying) {
                  this.ui.video[0].pause();
                  this.resumeVideo = true;
              }
        },

        getFocus: function () {
            if(this.resumeVideo) {
                this.ui.video[0].play();
            }
            this.resumeVideo = false;
        },


        showConclusion: function () {
            //this.conclusion.$el.fadeIn();
            this.endInteraction();
        },

        endInteraction: function () {
            this.trigger('mainview:activity-complete');
        }
    });

});