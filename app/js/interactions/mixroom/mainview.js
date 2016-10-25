/**
 * Created by jhoffsis on 7/13/15.
 */

define(["marionette", "app/vent", "ui/popup", "text!templates/interactions/mixroom/mainview.html", "text!templates/ui/popup_info.html", "text!templates/splashscreens/splash.html", "text!templates/splashscreens/conclusion.html"], function (Marionette, vent, Popup, text, popuptext, splashtext, conclusiontext) {
    return Marionette.ItemView.extend({

        template : text,

        ui: {
            //
            textboxContainer: '.info-container',
            splashContainer: '.splash-container',
            conclusionContainer: '.conclusion-container',
            video: 'video',
            videoContainer: '.mix-video-container',
            vidLink: '.vid-link',
            continueButton: '.continue-button',
            recordArm: '.mr-record-arm',
            record: '.mr-record',
            product: '.mr-product',
            productButton: '.mr-product-button',
            doneLight: '.mr-done-light'
        },

        events : {
            'click .main-button': 'onButtonClicked',
            'click @ui.productButton': 'onProductClicked',
            'click @ui.vidLink': 'showVideo'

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
                'containerClass': ''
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

            this.ui.videoContainer.hide();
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
            this.trigger('mainview:activity-start');

            TweenMax.to(this.ui.recordArm, 1.5, {delay: 0.5, rotation: '18deg', transformOrigin: '91px 103px', ease:Power1.easeOut});
            TweenMax.to(this.ui.record, 3.0, {delay: 1.0, rotation: '360deg', repeat: -1, ease: Linear.easeNone});
            setTimeout(function () {
                vent.trigger('play_sfx', 'vinyl_scratch');
            }.bind(this), 500);

        },

        onButtonClicked: function (e) {
            var $button = $(e.currentTarget),
                id = $button.attr('id'),
                dataID = $button.attr('data-id');
            switch (dataID) {
                case 'continue':
                    this.showConclusion();
                    break;
                case 'close':
                    this.hideVideo();
                    break;
                default:
                    break;
            }

            vent.trigger('play_sfx', 'button_click');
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

        onModelUpdate: function () {
            if (this.model.isComplete()) {
                this.buttonEnable(this.ui.continueButton, true);
            }
        },

        onProductClicked: function (e) {
            var $button = $(e.currentTarget), $doneLight,
                dataID = $button.parent().attr('data-id'),
                type = $button.hasClass('mr-features') ? 'features': 'benefits',
                numProducts = this.model.products.length,
                audioID = type + '_' + numProducts,
                product, textObj, title;

            this.model.setItem(dataID, type);

            product = this.model.currentProduct;
            title = product.get('title') != undefined ? product.get('title') : product.get('label');
            textObj = {
                header: title,
                body: '<h2>' + type.toUpperCase() + '</h2>' + product.get('specs')[type]
            };

            if (this.$currentButton != undefined) {
                this.$currentButton.removeClass('selected').addClass('completed');
            }
            if (this.$currentDoneLight != undefined) {
                this.$currentDoneLight.removeClass('selected').addClass('completed');
            }
            $doneLight = $button.parent().find('.mr-done-light.mr-' + type);
            $button.addClass('selected');
            $doneLight.addClass('selected');

            this.$currentDoneLight = $doneLight;
            this.$currentButton = $button;

            vent.trigger('play_sfx', audioID);

            this.showText(textObj);
        },

        showVideo: function (e) {

            var $link = $(e.currentTarget),
                videoFile = $link.attr('data-id'),
                markup = "<source src='"+videoFile+".mp4' type='video/mp4'>";
            this.ui.video.html(markup);
            this.ui.video[0].load();
            this.ui.video[0].play();
            this.videoPlaying = true;
            this.ui.videoContainer.fadeIn();
        },

        hideVideo: function () {
            this.ui.video[0].pause();
            this.ui.videoContainer.fadeOut();
            if (this.model.isComplete()) {
                this.buttonEnable(this.ui.continueButton, true);
            }
        },

        onVideoComplete: function () {
            this.videoPlaying = false;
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
        },

        showText: function (textObj) {
            this.textbox.$el.fadeOut(function () {
                this.textbox.setText(textObj);
                this.textbox.$el.fadeIn();
            }.bind(this));
        },

        hideText: function () {
            this.textbox.$el.fadeOut()
        },

        showConclusion: function () {
            this.conclusion.$el.fadeIn();
            this.trigger('mainview:show-conclusion');
        },

        endInteraction: function () {
            this.trigger('mainview:activity-complete');
        },

        onDestroy: function () {
            //
            TweenMax.killTweensOf(this.ui.record);
        }
    });

});