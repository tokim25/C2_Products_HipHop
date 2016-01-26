/**
 * Created by jhoffsis on 7/13/15.
 */

define(["marionette", "app/vent", "ui/popup", "text!templates/interactions/audio2/mainview.html", "text!templates/ui/popup_feedback.html", "text!templates/splashscreens/splash.html", "text!templates/splashscreens/conclusion.html"], function (Marionette, vent, Popup, text, popuptext, splashtext, conclusiontext) {
    return Marionette.ItemView.extend({

        template : text,

        ui: {
            //
            splashContainer: '.splash-container',
            conclusionContainer: '.conclusion-container',
            feedbackContainer: '.feedback-container',
            submitButton: '.submit-button',
            questionContainer: '.audio2-question-container',
            counterEverywhere: '#adholder-everywhere .ad-counter',
            counterPlatform: '#adholder-platform .ad-counter',
            droppables: '.audio2-ad-slot',
            scrim: '.scrim-background'
        },

        events : {
            'click @ui.submitButton': 'onButtonClicked'
        },

        initialize: function (options) {
            trace('mainview: initialize()');

            this.model = options.model;
            this.listenTo(this.model, 'model:update', this.onModelUpdate);
            this.listenTo(this.model, 'model:complete', this.onInteractionComplete);

        },

        onRender: function() {
            var textObj = {
                'template': popuptext,
                'showTitle': true,
                'title': '',
                'body': '',
                'buttons': [{'id': 'continue', 'label': 'OK!'}],
                'containerClass': 'blob1-popup'
            }
            this.feedback = new Popup(textObj);
            this.listenTo(this.feedback, 'continue:clicked', this.onFeedbackDismissed);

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

            TweenMax.set(this.feedback.$el.find('.popup-view'), {autoAlpha: 0.0});
            this.ui.scrim.hide();

            this.buttonEnable(this.ui.submitButton, false);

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
            this.model.nextQuestion(1);
            this.trigger('mainview:activity-start');
        },

        onButtonClicked: function (e) {
            var $button = $(e.currentTarget),
                id = $button.attr('id'),
                dataID = $button.attr('data-id');

            switch (dataID) {
                case 'submit':
                    this.checkAnswers();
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

        onModelUpdate: function (complete) {

            var curQuestion = this.model.curQuestion,
                slots = curQuestion.slots,
                $slotContainer = this.$('.audio2-ad-slots'),
                i, $draggable, $adholder,
                self = this;

            //destroy any existing draggables
            this.$('audo2-ad').draggable('destroy');

            //clear droppables of labels and dragged items
            this.$('.audio2-ad-slot').each(function (index, drop) {
                var $drop = $(drop),
                    $drag = $drop.find('.audio2-ad');

                if($drag.length) {
                    $drag.remove();
                }

                $drop.find('.audio2-ad-slot-label').html('');
                $drop.data('data-id', '');
                $drop.remove();
            }.bind(this));

            _.each(slots, function(slot, i) {
                var $slot = $('<div class="audio2-ad-slot" data-id="' + i + '"><div class="audio2-ad-slot-label"></div></div>');
                $slot.data('data-id', '');
                $slotContainer.append($slot);
            }.bind(this));

            //fill question
            this.ui.questionContainer.html(curQuestion.question);
            this.ui.questionContainer.hide();
            this.ui.questionContainer.fadeIn();

            //do everywhere
            for (i = 0; i<curQuestion.everywhere; i++) {
                $adholder = this.$('#adholder-everywhere .ad-holder');
                $draggable = $('<div class="audio2-ad ad-everywhere" data-id="everywhere"></div>');
                $adholder.append($draggable);
            }
            this.ui.counterEverywhere.html('X ' + curQuestion.everywhere);

            //do platform
            for (i = 0; i<curQuestion.platform; i++) {
                $adholder = this.$('#adholder-platform .ad-holder');
                $draggable = $('<div class="audio2-ad ad-platform" data-id="platform"></div>');
                $adholder.append($draggable);
            }
            this.ui.counterPlatform.html('X ' + curQuestion.platform);


            this.$('.audio2-ad-slot').droppable({
                drop: function (e, ui) {
                    var $drag = ui.draggable

                    self.doDrop($drag, $(this));

                },
                tolerance: 'intersect',
                hoverClass: 'over',
                accept: '.audio2-ad'
            });


            this.$('.audio2-ad').draggable({
                revert: function (isValid) {
                    var $this = $(this),
                        id = $this.attr('data-id');
                    if (!isValid && $this.parent().hasClass('ui-droppable')) {

                        //self.model.updateCount(id, 1);
                        self.undoDrop($this);
                        return true;
                    }

                    return !isValid;
                },
                revertDuration: 0.3,
                zIndex: 100,
                start: function (event, ui) {
                    var $this = $(this);
                    $this.addClass('dragging');
                },
                stop: function (event, ui) {
                    var $this = $(this);
                    $this.removeClass('dragging');
                    self.updateInventory();
                }
            }).css('position', 'absolute');

            // now fill in any pre-filled items

            this.$('.audio2-ad-slot').each(function (index, drop) {
                var slot = slots[index],
                    id = slot.prefilled, label,
                    $drop = $(drop),
                    $drag;

                if (id != undefined) {
                    label = id === 'platform' ? 'Platform Specific' : 'Audio Everywhere';
                    $drag = $('<div class="disabled audio2-ad ad-' + id + '" data-id="' + id + '"></div>');
                    $drop.append($drag);
                    $drop.find('.audio2-ad-slot-label').html(label);

                    $drag.css(
                        {
                            'top': 0,
                            'left': 0,
                            'position': 'relative'
                        }
                    );

                    $drop.addClass('disabled');

                }


            }.bind(this));

            setTimeout(function () {
                this.$('.audio2-ad-slot.disabled').droppable('disable');
            }.bind(this), 1000);

        },

        showFeedback: function (content, delay) {
            delay = delay || 0;

            this.feedback.setText(content);

            var correct = this.isCorrect(),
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

        onInteractionComplete: function () {
            this.showConclusion();
        },

        showConclusion: function () {
            this.conclusion.$el.fadeIn();
            this.trigger('mainview:show-conclusion');
        },

        doDrop: function ($drag, $drop) {
            var id = $drag.attr('data-id'),
                label = id === 'platform' ? 'Platform Specific' : 'Audio Everywhere',
                $prevDrag = $drop.find('.audio2-ad');

            if ($prevDrag.length) {
                this.undoDrop($prevDrag);
            }

            $drop.append($drag);
            $drop.find('.audio2-ad-slot-label').html(label);

            $drag.css(
                {
                    'top': 0,
                    'left': 0,
                    'position': 'relative'
                }
            );

            vent.trigger('play_sfx', 'drag_drop');
        },

        undoDrop: function ($drag) {
            var $drop = $drag.data('$drop'),
                id = $drag.attr('data-id'),
                $adholder = this.$('#adholder-' + id + ' .ad-holder');

            $drag.css(
                {
                    'top': 0,
                    'left': 0,
                    'position': 'absolute'
                }
            );

            if($drop) $drop.data('data-id', '');

            $adholder.append($drag);
        },

        updateInventory: function () {
            var curQuestion = this.model.curQuestion,
                numplatform = curQuestion.platform,
                numeverywhere = curQuestion.everywhere;

            var slotInventory = [];

            this.$('.audio2-ad-slot').not('.disabled').each(function (index, drop) {
                var id = undefined, $drop = $(drop), label = '';
                if ($drop.find('.audio2-ad')) {
                    id = $drop.find('.audio2-ad').attr('data-id'), label = '';
                    if (id == 'platform') {
                        numplatform --;
                        label = 'Platform- Specific';

                    }else if (id == 'everywhere') {
                        numeverywhere --;
                        label = 'Audio Everywhere'
                    }
                    $drop.find('.audio2-ad-slot-label').html(label);


                }

                trace("nSlots: ", 4);

                $drop.data('data-id', id);
                slotInventory.push(id);
                /*$drop.find('.audio2-ad-slot-label').html(label);
                $drop.data('data-id', id);*/
            }.bind(this));


            this.buttonEnable(this.ui.submitButton, (numeverywhere == 0 && numplatform == 0) );

            this.ui.counterEverywhere.html('X ' + numeverywhere);
            this.ui.counterPlatform.html('X ' + numplatform);
        },
        
        isCorrect: function () {
            var slots = this.model.curQuestion.slots, slot,
                $slot, dataID,
                allCorrect = true;
            this.$('.audio2-ad-slot').each(function (index, el) {
                $slot = $(el);
                dataID = $slot.data('data-id');
                slot = slots[index].accept;
                
                if (dataID != '' && slot.indexOf(dataID) < 0) {
                    allCorrect = false;
                    return;
                }
                
            }.bind(this));  
            
            return allCorrect;
        },

        resetIncorrectAnswers: function () {
            var slots = this.model.curQuestion.slots, slot,
                $slot, dataID, $drag;
            this.$('.audio2-ad-slot').each(function (index, el) {
                $slot = $(el);
                dataID = $slot.data('data-id');
                slot = slots[index].accept;

                if (dataID != '' && slot.indexOf(dataID) < 0) {
                    $drag = $slot.find('.audio2-ad');

                    if ($drag.length) {
                        this.undoDrop($drag);
                    }
                    $slot.data('data-id', '');
                }

            }.bind(this));

            this.updateInventory();
        },

        checkAnswers: function () {
            var allCorrect = this.isCorrect(),
                feedback = this.model.curQuestion.feedback,
                feedbackObj = allCorrect ? feedback.correct : feedback.wrong;

            this.showFeedback(feedbackObj);
        },
        
        onFeedbackDismissed: function () {
            this.hideFeedback(0);

            if (this.isCorrect()) {
                this.model.nextQuestion(1);
            } else {
                this.resetIncorrectAnswers();
            }

        },

        constructInteraction: function () {

        },

        endInteraction: function () {
            this.trigger('mainview:activity-complete');
        },

        onDestroy: function () {
        }
    });

});