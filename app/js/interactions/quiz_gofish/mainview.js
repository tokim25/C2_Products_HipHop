/**
 * Created by jhoffsis on 7/13/15.
 */

define(["marionette", "ui/popup", "text!templates/interactions/quiz_gofish/mainview.html", "text!templates/ui/popup_feedback.html", "text!templates/splashscreens/splash.html", "text!templates/splashscreens/conclusion.html"],
    function (Marionette, Popup, text, popuptext, splashtext, conclusiontext) {
        return Marionette.ItemView.extend({

            template: text,

            ui: {
                //
                splashContainer: '.splash-container',
                conclusionContainer: '.conclusion-container',
                feedbackContainer: '.gofish-feedback-box',
                questionBox: '.gofish-question-box',
                answerBox: '.gofish-answer-box',
                answerChoice: '.gofish-answer-choice.enabled',
                scrim: '.scrim-background'
            },

            events: {
                'click @ui.continueButton': 'onButtonClicked',
                'click @ui.answerChoice.enabled': 'onChoiceClicked'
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
                    'buttons': [{'id': 'continue', 'label': 'Got it!'}],
                    'containerClass': 'blob1-popup'
                }
                this.feedback = new Popup(textObj);
                this.listenTo(this.feedback, 'continue:clicked', this.checkAnswer);

                this.ui.feedbackContainer.append(this.feedback.render().el);

                var finalFeedbackObj = {
                    'template': popuptext,
                    'showTitle': true,
                    'title': '',
                    'body': '',
                    'buttons': [{'id': 'continue', 'label': 'OK'}],
                    'containerClass': 'pick-popup'
                }
                this.finalFeedback = new Popup(finalFeedbackObj);
                this.listenTo(this.finalFeedback, 'continue:clicked', this.onFinalFeedbackDismissed);

                this.ui.feedbackContainer.append(this.finalFeedback.render().el);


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
                TweenMax.set('.gofish-answer-choice', {autoAlpha: 0.0});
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
                this.finalFeedback.$el.show();

                this.model.reinitialize();

                this.model.nextQuestion(1);

                this.timerInterval = setInterval(function () {
                    this.updateTime();
                }.bind(this), 10);

                this.trigger('mainview:activity-start');

            },

            onModelUpdate: function () {
                var curQuestion = this.model.curQuestion,
                    $questionDiv = this.ui.questionBox.find('.content'),
                    $answerDiv = this.ui.answerBox.find('.content'),
                    $proto = this.$('.proto'),
                    $choice, letters = ["A:", "B:", "C:", "D:"];;

                //TODO: Animate answer and question onto screen

                $answerDiv.empty();

                _.each(curQuestion.choices, function (choice, index) {
                    $choice = $proto.clone();
                    $choice.removeClass('proto');
                    $choice.html('<span class="gofish-answer-letter">' + letters[index] +'</span><p>' + choice.text + '</p>')
                    $choice.data('choice', choice);
                    $choice.data('index', index);
                    $answerDiv.append($choice);
                    TweenMax.set($choice, {autoAlpha: 0.0});
                }.bind(this));

                $questionDiv.html(curQuestion.text);


                setTimeout(function () {
                    TweenMax.set(this.ui.questionBox, {autoAlpha: 1.0});
                    var heightOffset = this.ui.questionBox.find('.content').height() + this.ui.questionBox.position().top;
                    TweenMax.set(this.ui.questionBox, {autoAlpha: 0.0});

                    //TweenMax.set(this.ui.answerChoice, {autoAlpha: 0.0});


                    this.ui.answerBox.css('top', heightOffset + 25 + 'px');
                    TweenMax.set(this.ui.questionBox, {rotationX: '-=180deg'});

                    var tl = new TimelineMax();
                    tl.add(TweenMax.to(this.ui.questionBox, 0.5, {rotationX: '+=180deg', autoAlpha: 1.0}))
                        .add(TweenMax.staggerTo('.gofish-answer', 1.0, {delay: 0.3, autoAlpha: 1.0}, 0.4));
                }.bind(this), 100);



            },

            nextQuestion: function () {
                this.model.nextQuestion(1);
            },

            onChoiceClicked: function (e) {
                var $choice = $(e.currentTarget),
                    choice = $choice.data('choice'),
                    index = $choice.data('index'),
                    /*feedbackObj = {
                        header: this.model.get('text').feedbackTitle[choice.result],
                        body: '<p>' + choice.feedback + '</p>'
                    };*/
                    feedbackObj = {
                        header: choice.feedback.title,
                        body: '<p>' + choice.feedback.body + '</p>'
                    };

                $choice.addClass('selected').removeClass('enabled');

                this.$selectedChoice = $choice;

                this.model.updateChoice(index);

                this.showFeedback(feedbackObj, 0.2);

                //TODO: remove the following. Leaving in for now because moved this funcitonality into feedback continue button

            },

            onButtonClicked: function (e) {
                var $button = $(e.currentTarget),
                    id = $button.attr('id'),
                    dataID = $button.attr('data-id');

                // Interaction is complete
            },

            checkAnswer: function () {

                this.hideFeedback(0);

                if(this.model.isCorrect()) {
                    TweenMax.to(this.ui.questionBox, 0.5, {autoAlpha: 0.0});
                    TweenMax.staggerTo('.ratecard-answer', 0.5, {autoAlpha: 0.0}, 0.2);
                    setTimeout(function () {
                        this.nextQuestion();
                    }.bind(this), 1500);;

                } else {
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

            showFinalFeedback: function (content) {

                var $line = this.ui.lines.last(),
                    $path = $line.find('path'),
                    $popup = this.finalFeedback.$el.find('.popup-view'),
                    tl = new TimelineMax({onComplete: this.pedalComplete, onCompleteScope: this});

                tl.add(TweenMax.set($line, {autoAlpha: 1.0}))
                    .add(TweenMax.to($path, 1.5, {drawSVG: '0 100%', ease: Power3.easeOut}))
                    .add(TweenMax.to($popup, 0.5, {delay:delay, autoAlpha: 1.0, top: '50%', ease: Back.easeOut}));

                this.finalFeedback.setText(content);

                //TODO: size the scrim to $win dimensions, or include onresize method
                this.ui.scrim.fadeIn(300);
            },

            hideFinalFeedback: function (delay) {

                delay = delay || 0;

                //this.feedback.$el.delay(delay).fadeOut();
                TweenMax.to(this.finalFeedback.$el.find('.popup-view'), 0.5, {delay:delay, autoAlpha: 0.0, top: '0%'})

                this.ui.scrim.fadeOut(300);
            },

            onInteractionComplete: function () {
                //this.showFinalFeedback(this.showFinalFeedback(this.model.get('text').finalFeedback));
                
                this.showConclusion();
            },

            constructInteraction: function () {
                setTimeout(function () {
                    this.timerInterval = null;
                    this.waveObj1 = {angle: 0, startY: this.$('#gofish-wave1').offset().top , addOn: 1.5, deltaAngle: 0.1};
                    this.waveObj2 = {angle: 0.5, startY: this.$('#gofish-wave2').offset().top, addOn: 1, deltaAngle: 0.08};
                    this.waveObj3 = {angle: 0.75, startY: this.$('#gofish-wave3').offset().top, addOn: 0.8, deltaAngle: 0.05};
                    this.waveObj4 = {angle: 1.0, startY: this.$('#gofish-wave4').offset().top, addOn: 1.2, deltaAngle: 0.07};
                }.bind(this), 500);


            },

            updateTime: function () {
                this.animate();
            },

            animate: function () {
                for(var i = 1; i<=4; i++) {
                    var $wave = this.$('#gofish-wave' + i),
                        obj = this['waveObj' + i],
                        yPos = obj.startY + obj.addOn * Math.cos(obj.angle += obj.deltaAngle);

                    $wave.css({top: yPos});
                }
            },

            onFinalFeedbackDismissed: function () {
                this.hideFinalFeedback(0);
                this.showConclusion();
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