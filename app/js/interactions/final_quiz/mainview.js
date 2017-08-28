/**
 * Created by jhoffsis on 7/13/15.
 */

define(["app/interactions/final_quiz/mainview",
        "ui/popup",
        "text!templates/splashscreens/splash.html",
        "text!templates/splashscreens/conclusion.html"],
    function (Quiz, Popup, splashtext, conclusiontext) {
        return Quiz.extend({

            onRender: function () {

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

                this.ui.popup.addClass('blob1-popup');

                this.constructInteraction();
            }

        });

    });