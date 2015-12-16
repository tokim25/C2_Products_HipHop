/**
 * Created by jhoffsis on 7/13/15.
 */

define(["marionette", "app/vent", "ui/popup", "text!templates/interactions/coregame/mainview.html", "text!templates/ui/popup_feedback.html", "text!templates/splashscreens/splash.html", "text!templates/splashscreens/conclusion.html"],
    function (Marionette, vent, Popup, text, popuptext, splashtext, conclusiontext) {
        return Marionette.ItemView.extend({

            template: text,

            ui: {
                //
                splashContainer: '.splash-container',
                conclusionContainer: '.conclusion-container',
                feedbackContainer: '.coregame-feedback-box',
                questionBox: '.coregame-question-box',
                answerBox: '.coregame-answer-box',
                answerChoice: '.coregame-answer-choice.enabled',
                needle: '.coregame-needle',
                gauge: '.coregame-gauge',
                speechBox: '.coregame-speechbox',
                microphone: '.coregame-mic',
                scrim: '.scrim-background'
            },

            events: {
                'click @ui.continueButton': 'onButtonClicked'
            },

            initialize: function (options) {
                this.model = options.model;

                this.listenTo(this.model, 'model:update', this.onModelUpdate);
                this.listenTo(this.model, 'model:complete', this.onInteractionComplete);

            },

            onRender: function () {
                var textObj = {
                    'template': popuptext,
                    'showTitle': true,
                    'title': '',
                    'body': '',
                    'buttons': [{'id': 'continue', 'label': 'OK!'}],
                    'containerClass': 'blob1-popup'
                }
                this.feedback = new Popup(textObj);
                this.listenTo(this.feedback, 'continue:clicked', this.checkAnswer);

                this.ui.feedbackContainer.append(this.feedback.render().el);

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

                this.ui.scrim.hide();

                this.constructInteraction();

                this.$win = $(document);

                TweenMax.set(this.ui.questionBox, {autoAlpha: 0.0});
                TweenMax.set('.ratecard-answer', {autoAlpha: 0.0});
                TweenMax.set(this.feedback.$el.find('.popup-view'), {autoAlpha: 0.0});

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

                this.feedback.$el.show();

                this.model.reinitialize();

                this.model.nextQuestion(1);
                this.trigger('mainview:activity-start');

            },

            onModelUpdate: function () {
                var curQuestion = this.model.curQuestion,
                    $questionDiv = this.ui.questionBox.find('.content'),
                    $answerDiv = this.ui.answerBox.find('.content'),
                    type = curQuestion.type,
                    protoClass = 'proto-' + type,
                    $proto = this.$('.' + protoClass),
                    srcFixed = this.model.getSrcByID(curQuestion.image.fixed),
                    srcScrolling = this.model.getSrcByID(curQuestion.image.scrolling),
                    $choice, letters = ["A:", "B:", "C:", "D:"];

                $questionDiv.html(curQuestion.text);

                $answerDiv.empty();


                setTimeout(function () {

                }.bind(this), 100);



            },

            nextQuestion: function () {
                this.model.nextQuestion(1);
            },

            onChoiceClicked: function (e) {
                var $choice = $(e.currentTarget),
                    choice = $choice.data('choice'),
                    index = $choice.data('index'),
                    feedbackObj = {
                        header: choice.feedback.title,
                        body: '<p>' + choice.feedback.body + '</p>'
                    };

                $choice.addClass('selected').removeClass('enabled');

                this.$selectedChoice = $choice;

                this.model.updateChoice(index);

                this.showFeedback(feedbackObj, 0.2);

                vent.trigger('play_sfx', 'answer_click');


            },

            onButtonClicked: function (e) {
                var $button = $(e.currentTarget),
                    id = $button.attr('id'),
                    dataID = $button.attr('data-id');

                vent.trigger('play_sfx', 'button_click');

                // Interaction is complete
            },

            checkAnswer: function () {

                this.hideFeedback(0);

                if(this.model.isCorrect()) {
                    TweenMax.to(this.ui.questionBox, 0.5, {autoAlpha: 0.0});
                    TweenMax.staggerTo('.coregame-answer', 0.5, {autoAlpha: 0.0}, 0.2);
                    setTimeout(function () {
                        this.nextQuestion();
                    }.bind(this), 1500);

                    this.$selectedChoice.addClass('disabled').removeClass('enabled selected');
                }

            },

            showFeedback: function (content, delay) {
                delay = delay || 0;

                this.feedback.setText(content);

                var correct = this.model.isCorrect(),
                    $popup = this.feedback.$el.find('.popup-view');

                if(correct) {
                    $popup.addClass('correct');
                }

                TweenMax.set($popup, {scale: 0.7})
                TweenMax.to($popup, 0.5, {delay:delay, autoAlpha: 1.0, scale: 1.0, ease: Back.easeOut});

                setTimeout(function () {
                    vent.trigger('play_sfx', 'popup');
                }.bind(this), delay*1000);

                //TODO: size the scrim to $win dimensions, or include onresize method
                this.ui.scrim.fadeIn(300);
            },

            hideFeedback: function (delay) {

                delay = delay || 0;

                var $popup = this.feedback.$el.find('.popup-view');

                $popup.removeClass('correct');
                TweenMax.to($popup, 0.5, {delay:delay, autoAlpha: 0.0, ease: Power3.easeOut})

                this.ui.scrim.fadeOut(300);
            },


            onInteractionComplete: function () {
                this.showConclusion();
            },

            constructInteraction: function () {
                var self = this;


                setTimeout(function () {

                }.bind(this), 200);
            },

            showConclusion: function () {
                this.conclusion.$el.fadeIn();
                this.trigger('mainview:show-conclusion');
            },

            endInteraction: function () {
                this.trigger('mainview:activity-complete');
            },

            onDestroy: function () {
            }


        });

    });